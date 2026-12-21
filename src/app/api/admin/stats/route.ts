import { loadBoard } from "@/lib/board";
import { buildDigestPreview } from "@/lib/digest";
import { requireOwner } from "@/lib/owner";
import { latestRefresh } from "@/lib/refresh-board";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  const board = await loadBoard();
  const refresh = await latestRefresh().catch(() => null);
  const digest = await buildDigestPreview();
  const lock = await sql<{ locked_at: string | Date | null }>("select locked_at from refresh_lock where id = 1").catch(() => []);
  const lockedAt = lock[0]?.locked_at;
  const lockedStamp = lockedAt instanceof Date ? lockedAt.getTime() : lockedAt ? Date.parse(String(lockedAt)) : NaN;
  const refreshRunning = Number.isFinite(lockedStamp) && Date.now() - lockedStamp < 30 * 60 * 1000;

  const [newsletter, organizers, pro] = await Promise.all([
    sql<{ count: number }>("select count(*)::int as count from newsletter_signups"),
    sql<{ count: number }>("select count(*)::int as count from organizer_submissions"),
    sql<{ count: number }>("select count(*)::int as count from pro_waitlist"),
  ]);

  const recentNewsletter = await sql<{ email: string; region: string | null; vendor_type: string | null; created_at: string | Date }>(
    "select email, region, vendor_type, created_at from newsletter_signups order by created_at desc limit 12",
  );
  const recentOrganizers = await sql<{ event_name: string; city: string; plan: string; email: string; created_at: string | Date }>(
    "select event_name, city, plan, email, created_at from organizer_submissions order by created_at desc limit 12",
  );

  return Response.json(
    {
      liveListings: board.listings.length,
      lastUpdated: board.lastUpdated,
      newsletterSignups: Number(newsletter[0]?.count ?? 0),
      organizerSubmissions: Number(organizers[0]?.count ?? 0),
      proWaitlist: Number(pro[0]?.count ?? 0),
      refreshRunning,
      refresh,
      digest: {
        generatedAt: digest.generatedAt,
        subject: digest.subject,
        listingCount: digest.listingCount,
        sendMode: digest.sendMode,
        lastAttemptAt: digest.lastAttemptAt,
        lastSendStatus: digest.lastSendStatus,
        lastSentCount: digest.lastSentCount,
      },
      recentNewsletter,
      recentOrganizers,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
