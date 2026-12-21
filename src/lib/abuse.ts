import { sql } from "./db";
import { readSignedVisitorId } from "./visitor";

// Visitor IP headers such as X-Forwarded-For and X-Real-IP can be set by the
// sender, so rate limits key off a server-signed cookie instead. Requests with
// no valid cookie share one anonymous bucket, and every route also has a cap.
export async function visitorKey(request: Request): Promise<string> {
  return (await readSignedVisitorId(request.headers.get("cookie"))) ?? "anonymous";
}

export function honeypotFilled(body: Record<string, unknown> | null): boolean {
  const value = body?.companyWebsite;
  return typeof value === "string" ? value.trim() !== "" : value != null && value !== "";
}

export async function enforceRateLimit(
  request: Request,
  route: string,
  limit: number,
): Promise<Response | null> {
  const visitorLimited = await hitBucket(`${route}:${await visitorKey(request)}`, limit);
  if (visitorLimited) return visitorLimited;
  return hitBucket(`${route}:all`, Math.max(limit * 12, 40));
}

async function hitBucket(bucket: string, limit: number): Promise<Response | null> {
  const rows = await sql<{ hit_count: number; window_start: string | Date }>(
    `insert into form_rate_limits (bucket, window_start, hit_count)
     values ($1, now(), 1)
     on conflict (bucket) do update set
       hit_count = case
         when form_rate_limits.window_start < now() - interval '10 minutes' then 1
         else form_rate_limits.hit_count + 1
       end,
       window_start = case
         when form_rate_limits.window_start < now() - interval '10 minutes' then now()
         else form_rate_limits.window_start
       end
     returning hit_count, window_start`,
    [bucket],
  );
  const hits = Number(rows[0]?.hit_count ?? 1);
  if (hits > limit) {
    return Response.json(
      { error: "Too many submissions from this browser. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }
  return null;
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  const raw = await request.text();
  if (raw.length > 8000) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}
