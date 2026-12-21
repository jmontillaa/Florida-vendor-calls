import { enforceRateLimit, honeypotFilled, readJsonBody } from "@/lib/abuse";
import { sql } from "@/lib/db";
import { boundedText, cleanDate, cleanEmail, cleanHttpUrl, optionalText } from "@/lib/forms";
import { checkoutPreviewMessage } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const PLANS = new Set(["free", "featured", "newsletter_sponsor"]);

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, "organizers", 4);
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body) return Response.json({ error: "Send a valid event submission." }, { status: 400 });
  if (honeypotFilled(body)) return Response.json({ error: "Could not save that submission." }, { status: 400 });

  const organizerName = boundedText(body.organizerName, 120);
  const email = cleanEmail(body.email);
  const eventName = boundedText(body.eventName, 180);
  const city = boundedText(body.city, 80);
  const plan = boundedText(body.plan, 40);
  const applyUrl = cleanHttpUrl(body.applyUrl);
  const startDate = cleanDate(body.startDate);
  const endDate = cleanDate(body.endDate);
  const notes = optionalText(body.notes, 1000);

  if (!organizerName || !email || !eventName || !city) {
    return Response.json({ error: "Name, email, event name, and city are required and must be a reasonable length." }, { status: 400 });
  }
  if (!plan || !PLANS.has(plan)) {
    return Response.json({ error: "Choose a listing option." }, { status: 400 });
  }
  if (applyUrl === undefined) {
    return Response.json({ error: "Application URL must be a normal http or https link." }, { status: 400 });
  }
  if (startDate === undefined || endDate === undefined) {
    return Response.json({ error: "Use real dates in YYYY-MM-DD form." }, { status: 400 });
  }
  if (notes === undefined) {
    return Response.json({ error: "Notes must be 1,000 characters or fewer." }, { status: 400 });
  }

  await sql(
    `insert into organizer_submissions (
      organizer_name, email, event_name, city, start_date, end_date, apply_url, plan, notes, payment_status
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      organizerName,
      email,
      eventName,
      city,
      startDate,
      endDate,
      applyUrl,
      plan,
      notes,
      plan === "free" ? "not_required" : "preview_unpaid",
    ],
  );

  return Response.json({ message: checkoutPreviewMessage(plan) });
}
