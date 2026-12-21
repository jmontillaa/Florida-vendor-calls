import { requireOwner } from "@/lib/owner";
import { buildDigestPreview, sendDigest } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const preview = await buildDigestPreview();
  return Response.json(preview, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  try {
    const result = await sendDigest();
    return Response.json(result, { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Digest send failed";
    return Response.json(
      { mode: process.env.RESEND_API_KEY?.trim() ? "resend" : "preview", sent: 0, message },
      { status: 502, headers: { "cache-control": "private, no-store" } },
    );
  }
}
