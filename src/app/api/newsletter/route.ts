import { enforceRateLimit, honeypotFilled, readJsonBody } from "@/lib/abuse";
import { sql } from "@/lib/db";
import { cleanEmail, optionalText } from "@/lib/forms";
import { REGIONS, VENDOR_TYPES } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "newsletter", 8);
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: "Send a valid signup." }, { status: 400 });
  if (honeypotFilled(body)) return Response.json({ error: "Could not save that signup." }, { status: 400 });

  const email = cleanEmail(body.email);
  if (!email) return Response.json({ error: "Enter a valid email address." }, { status: 400 });

  const region = optionalText(body.region, 40);
  const vendorType = optionalText(body.vendorType, 40);
  if (region === undefined || vendorType === undefined) {
    return Response.json({ error: "One of the signup fields is too long." }, { status: 400 });
  }
  if (region && !REGIONS.includes(region as (typeof REGIONS)[number])) {
    return Response.json({ error: "Choose a listed Florida region." }, { status: 400 });
  }
  if (vendorType && !VENDOR_TYPES.includes(vendorType as (typeof VENDOR_TYPES)[number])) {
    return Response.json({ error: "Choose a listed vendor type." }, { status: 400 });
  }

  const inserted = await sql<{ id: number }>(
    `insert into newsletter_signups (email, region, vendor_type)
     values ($1, $2, $3)
     on conflict (lower(email)) do nothing
     returning id`,
    [email, region, vendorType],
  );

  if (inserted.length === 0) {
    return Response.json({ message: "You're already on the list." });
  }
  return Response.json({ message: "You are on the free weekly digest list." });
}
