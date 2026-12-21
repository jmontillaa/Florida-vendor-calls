import { sql } from "./db";

export const VISITOR_COOKIE = "fvc_vid";

const VISITOR_ID = /^[a-f0-9]{32}$/;
const SIGNATURE = /^[a-f0-9]{64}$/;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomHex(size: number): string {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function rateLimitSecret(): Promise<string> {
  const existing = await sql<{ value: string }>(
    "select value from app_runtime_secrets where name = $1",
    ["form_rate_limit"],
  );
  if (existing[0]?.value) return existing[0].value;

  const created = randomHex(32);
  await sql(
    `insert into app_runtime_secrets (name, value)
     values ($1, $2)
     on conflict (name) do nothing`,
    ["form_rate_limit", created],
  );
  const stored = await sql<{ value: string }>(
    "select value from app_runtime_secrets where name = $1",
    ["form_rate_limit"],
  );
  return stored[0]?.value || created;
}

async function signVisitorId(id: string): Promise<string> {
  const secret = await rateLimitSecret();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(id));
  return bytesToHex(new Uint8Array(signature));
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

export async function issueVisitorCookie(): Promise<string> {
  const id = randomHex(16);
  return `${id}.${await signVisitorId(id)}`;
}

export async function readSignedVisitorId(cookieHeader: string | null): Promise<string | null> {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key !== VISITOR_COOKIE) continue;
    const value = rest.join("=").trim();
    const [id, signature] = value.split(".");
    if (!id || !signature || !VISITOR_ID.test(id) || !SIGNATURE.test(signature)) return null;
    const expected = await signVisitorId(id);
    return safeEqual(signature, expected) ? id : null;
  }
  return null;
}
