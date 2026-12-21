import { adminCookieHeader, adminSecret } from "@/lib/owner";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = adminSecret();
  if (!secret) {
    return Response.json({ error: "Admin login is not configured." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = body?.password?.trim() ?? "";
  if (!password || password !== secret) {
    return Response.json({ error: "Only the board owner can view these stats." }, { status: 401 });
  }

  return Response.json(
    { ok: true },
    {
      headers: {
        "cache-control": "private, no-store",
        "set-cookie": adminCookieHeader(),
      },
    },
  );
}
