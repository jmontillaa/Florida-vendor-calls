import { createHmac, timingSafeEqual } from "node:crypto";
import { getIdentity } from "../../cursor/identity.js";
import { callerOwnerId, mayViewAdmin, PUBLISHER_USER_ID } from "./owner-access";

type PersonIdentity = {
  verified: true;
  kind: "person";
  userId: number;
  appVisibility: "private" | "team" | "public";
  name: string;
  email: string;
  simulated?: boolean;
};

type KeyIdentity = {
  verified: true;
  kind: "key";
  ownerUserId?: number;
  appVisibility: "private" | "team" | "public";
  name: string;
  email: string;
  simulated?: boolean;
};

export type ViewerIdentity = PersonIdentity | KeyIdentity;

const ADMIN_COOKIE = "fvc_admin";

function headerValue(request: Request | Headers, name: string): string {
  const headers = request instanceof Headers ? request : request.headers;
  return headers.get(name) ?? "";
}

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function isGrokHost(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

function isLocalPreview(): boolean {
  return !isProduction() && !isGrokHost();
}

export function adminSecret(): string {
  return process.env.ADMIN_SECRET?.trim() || process.env.ADMIN_PASSWORD?.trim() || "";
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function adminCookieValue(): string {
  const secret = adminSecret();
  if (!secret) return "";
  return createHmac("sha256", secret).update("florida-vendor-calls-admin").digest("hex");
}

function cookieFromHeader(cookieHeader: string): string {
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [name, ...rest] = part.trim().split("=");
    if (name === ADMIN_COOKIE) return rest.join("=");
  }
  return "";
}

export function adminCredentialAccepted(request: Request | Headers): boolean {
  const secret = adminSecret();
  if (!secret) return false;
  const authorization = headerValue(request, "authorization");
  if (authorization.toLowerCase().startsWith("bearer ") && safeEqual(authorization.slice(7).trim(), secret)) {
    return true;
  }
  const cookie = cookieFromHeader(headerValue(request, "cookie"));
  const expected = adminCookieValue();
  return Boolean(cookie && expected && safeEqual(cookie, expected));
}

export function adminCookieHeader(): string {
  const value = adminCookieValue();
  const secure = isProduction() ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`;
}

function secretViewer(): ViewerIdentity {
  return {
    verified: true,
    kind: "person",
    userId: PUBLISHER_USER_ID,
    appVisibility: "public",
    name: "Board owner",
    email: "",
  };
}

export async function rememberPrivateOwner(_request: Request | Headers): Promise<void> {
  // The owner is the publisher. A visitor cannot claim the role by arriving first.
}

export async function requireOwner(request: Request | Headers): Promise<ViewerIdentity | Response> {
  if (adminCredentialAccepted(request)) return secretViewer();

  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json({ error: "Only the board owner can view these stats." }, { status: 401 });
  }

  const viewer = identity as ViewerIdentity;
  if (isLocalPreview() && viewer.kind === "person") return viewer;

  // Production hosts without a Grok identity header must not fall back to the simulated developer viewer.
  if (isProduction() && !isGrokHost()) {
    return Response.json({ error: "Only the board owner can view these stats." }, { status: 401 });
  }

  const userId = callerOwnerId(viewer);
  if (
    !mayViewAdmin({
      localPreview: false,
      kind: viewer.kind,
      callerId: userId,
    })
  ) {
    return Response.json({ error: "Only the board owner can view these stats." }, { status: 403 });
  }
  return viewer;
}

export async function viewerIsOwner(request: Request | Headers): Promise<boolean> {
  const result = await requireOwner(request);
  return !(result instanceof Response);
}

export function publisherUserId(): number {
  return PUBLISHER_USER_ID;
}
