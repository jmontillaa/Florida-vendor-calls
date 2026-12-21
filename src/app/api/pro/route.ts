import { enforceRateLimit, honeypotFilled, readJsonBody } from "@/lib/abuse";
import { sql } from "@/lib/db";
import { cleanEmail, optionalText } from "@/lib/forms";
import { CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "pro", 8);
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: "Send a valid waitlist signup." }, { status: 400 });
  if (honeypotFilled(body)) return Response.json({ error: "Could not save that signup." }, { status: 400 });

  const email = cleanEmail(body.email);
  if (!email) return Response.json({ error: "Enter a valid email address." }, { status: 400 });

  const city = optionalText(body.city, 80);
  const category = optionalText(body.category, 40);
  if (city === undefined || category === undefined) {
    return Response.json({ error: "One of the waitlist fields is too long." }, { status: 400 });
  }
  if (category && !CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return Response.json({ error: "Choose a listed category." }, { status: 400 });
  }

  const inserted = await sql<{ id: number }>(
    `insert into pro_waitlist (email, city, category)
     values ($1, $2, $3)
     on conflict (lower(email)) do nothing
     returning id`,
    [email, city, category],
  );

  if (inserted.length === 0) {
    return Response.json({ message: "You're already on the list." });
  }
  return Response.json({ message: "You are on the Vendor Pro waitlist. No payment was collected." });
}
