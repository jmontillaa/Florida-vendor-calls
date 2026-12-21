import { BRAND } from "./brand";
import { loadBoard } from "./board";
import { sql } from "./db";
import { daysUntil, floridaToday, formatDateRange } from "./listing-format";
import type { Listing } from "./types";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type DigestPreview = {
  generatedAt: string;
  subject: string;
  html: string;
  text: string;
  listingCount: number;
  sendMode: "preview" | "resend";
  lastAttemptAt: string | null;
  lastSendStatus: string | null;
  lastSentCount: number;
};

function closingSoon(listings: Listing[], today: string): Listing[] {
  return listings
    .filter((listing) => {
      if (!listing.applicationDeadline) return false;
      const days = daysUntil(listing.applicationDeadline, today);
      return days >= 0 && days <= 14;
    })
    .sort(
      (a, b) =>
        (a.applicationDeadline || "").localeCompare(b.applicationDeadline || "") || a.name.localeCompare(b.name),
    )
    .slice(0, 12);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function stamp(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

async function readDigestStatus(): Promise<{
  lastAttemptAt: string | null;
  lastSendStatus: string | null;
  lastSentCount: number;
}> {
  const rows = await sql<{
    last_attempt_at: string | Date | null;
    last_send_status: string | null;
    last_sent_count: number | null;
  }>(
    `select last_attempt_at, last_send_status, last_sent_count
     from digest_previews
     where id = 1`,
  ).catch(() => []);
  return {
    lastAttemptAt: stamp(rows[0]?.last_attempt_at),
    lastSendStatus: rows[0]?.last_send_status ?? null,
    lastSentCount: Number(rows[0]?.last_sent_count ?? 0),
  };
}

export async function buildDigestPreview(): Promise<DigestPreview> {
  const today = floridaToday();
  const board = await loadBoard();
  const picks = closingSoon(board.listings, today);
  const subject = `${BRAND.name}: Florida vendor calls closing soon`;
  const lines = picks.map((listing) => {
    const deadline = listing.applicationDeadline || "Open";
    const soon =
      listing.applicationDeadline && daysUntil(listing.applicationDeadline, today) <= 7
        ? "Closing this week"
        : "Closing soon";
    return `${soon}: ${listing.name} · ${listing.city} · ${formatDateRange(listing.startDate, listing.endDate)} · apply by ${deadline} · ${listing.applyUrl}`;
  });
  const text = [
    BRAND.name,
    BRAND.url,
    "",
    "These Florida vendor calls close in the next 14 days.",
    "",
    ...lines,
    "",
    `Questions: ${BRAND.email}`,
  ].join("\n");
  const items = picks
    .map((listing) => {
      const days = listing.applicationDeadline ? daysUntil(listing.applicationDeadline, today) : null;
      const label = days != null && days <= 7 ? "Closing this week" : "Closing in the next two weeks";
      return `<li><strong>${escapeHtml(label)}</strong>: ${escapeHtml(listing.name)} — ${escapeHtml(listing.city)} — ${escapeHtml(formatDateRange(listing.startDate, listing.endDate))}. Apply by ${escapeHtml(listing.applicationDeadline || "the posted deadline")}. <a href="${escapeHtml(listing.applyUrl)}">View the call</a></li>`;
    })
    .join("");
  const html = `<div style="font-family:Georgia,serif;color:#1d2a24">
    <h1>${escapeHtml(BRAND.name)}</h1>
    <p>Florida vendor calls closing in the next 14 days.</p>
    <ul>${items || "<li>No calls are closing in the next two weeks.</li>"}</ul>
    <p><a href="${BRAND.url}">${escapeHtml(BRAND.url)}</a><br>${escapeHtml(BRAND.email)}</p>
  </div>`;

  await sql(
    `insert into digest_previews (id, generated_at, subject, html, text_body, listing_count)
     values (1, now(), $1, $2, $3, $4)
     on conflict (id) do update set
       generated_at = now(),
       subject = excluded.subject,
       html = excluded.html,
       text_body = excluded.text_body,
       listing_count = excluded.listing_count`,
    [subject, html, text, picks.length],
  ).catch(() => undefined);

  const status = await readDigestStatus();
  return {
    generatedAt: new Date().toISOString(),
    subject,
    html,
    text,
    listingCount: picks.length,
    sendMode: process.env.RESEND_API_KEY?.trim() ? "resend" : "preview",
    ...status,
  };
}

async function recordDigestAttempt(status: string, sent: number): Promise<void> {
  await sql(
    `update digest_previews
     set last_attempt_at = now(),
         last_send_status = $1,
         last_sent_count = $2
     where id = 1`,
    [status, sent],
  ).catch(() => undefined);
}

export async function sendDigest(): Promise<{ mode: "preview" | "resend"; sent: number; message: string }> {
  const preview = await buildDigestPreview();
  const key = process.env.RESEND_API_KEY?.trim() ?? "";
  if (!key) {
    const message = "Digest is in preview mode. No email was sent because Resend is not connected.";
    await recordDigestAttempt(message, 0);
    return { mode: "preview", sent: 0, message };
  }

  const subscribers = await sql<{ email: string }>("select email from newsletter_signups order by created_at");
  let sent = 0;
  try {
    for (const subscriber of subscribers) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: `${BRAND.name} <${BRAND.email}>`,
          to: [subscriber.email],
          subject: preview.subject,
          html: preview.html,
          text: preview.text,
        }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(`Resend rejected a digest email (${response.status}). ${detail}`.slice(0, 300));
      }
      sent += 1;
    }
    const message = `Sent the weekly digest to ${sent} subscribers.`;
    await recordDigestAttempt(message, sent);
    return { mode: "resend", sent, message };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Digest send failed";
    await recordDigestAttempt(message, sent);
    throw error;
  }
}

export async function maybeRunWeeklyDigest(): Promise<void> {
  const status = await readDigestStatus();
  const last = status.lastAttemptAt ? Date.parse(status.lastAttemptAt) : NaN;
  if (Number.isFinite(last) && Date.now() - last < WEEK_MS) return;
  try {
    await sendDigest();
  } catch {
    // Keep the site up if a later Resend key is present but sending fails.
  }
}
