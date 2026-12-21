import type { Metadata } from "next";
import { AdminActions } from "@/components/AdminActions";
import { AdminLogin } from "@/components/AdminLogin";
import { adminSecret } from "@/lib/owner";
import { loadBoard } from "@/lib/board";
import { sql } from "@/lib/db";
import { buildDigestPreview } from "@/lib/digest";
import { requireOwner } from "@/lib/owner";
import { latestRefresh } from "@/lib/refresh-board";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Board stats",
  robots: { index: false, follow: false },
};

type CountRow = { count: string | number };

function formatWhen(value: string | null | undefined): string {
  if (!value) return "Not yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
}

export default async function AdminPage() {
  const headerList = await headers();
  const owner = await requireOwner(headerList);
  if (owner instanceof Response) {
    return (
      <main className="shell section">
        <h1>Board stats</h1>
        <p className="lede">This page is only available to the board owner.</p>
        {adminSecret() ? <AdminLogin /> : null}
      </main>
    );
  }

  const board = await loadBoard();
  const refresh = await latestRefresh().catch(() => null);
  const digest = await buildDigestPreview();
  const [newsletter, organizers, pro] = await Promise.all([
    sql<CountRow>("select count(*)::int as count from newsletter_signups"),
    sql<CountRow>("select count(*)::int as count from organizer_submissions"),
    sql<CountRow>("select count(*)::int as count from pro_waitlist"),
  ]);

  const recentOrganizers = await sql<{
    event_name: string;
    city: string;
    plan: string;
    email: string;
    created_at: string | Date;
  }>("select event_name, city, plan, email, created_at from organizer_submissions order by created_at desc limit 12");

  const recentNewsletter = await sql<{
    email: string;
    region: string | null;
    vendor_type: string | null;
    created_at: string | Date;
  }>("select email, region, vendor_type, created_at from newsletter_signups order by created_at desc limit 12");
  const recentPro = await sql<{ email: string; city: string | null; category: string | null; created_at: string | Date }>(
    "select email, city, category, created_at from pro_waitlist order by created_at desc limit 12",
  );

  return (
    <main className="shell section">
      <div className="kicker">Owner preview</div>
      <h1>Board stats</h1>
      <p className="lede">
        Signed in as {owner.kind === "person" ? owner.name || owner.email || "the board owner" : "the board owner"}.
        {owner.simulated ? " This local preview uses a simulated viewer." : ""}
      </p>
      <div className="stats">
        <div className="stat"><span className="muted">Live listings</span><b>{board.listings.length}</b></div>
        <div className="stat"><span className="muted">Newsletter subscribers</span><b>{Number(newsletter[0]?.count ?? 0)}</b></div>
        <div className="stat"><span className="muted">Organizer submissions</span><b>{Number(organizers[0]?.count ?? 0)}</b></div>
        <div className="stat"><span className="muted">Pro waitlist</span><b>{Number(pro[0]?.count ?? 0)}</b></div>
      </div>

      <div className="panel" style={{ padding: 18, marginBottom: 16 }}>
        <h2>Daily refresh</h2>
        <p className="muted">
          Last run {formatWhen(refresh?.finishedAt || refresh?.startedAt)} · status{" "}
          {refresh?.error ? "error" : refresh?.finishedAt ? "ok" : refresh ? "running" : "not yet"} · trigger{" "}
          {refresh?.trigger || "none"}
        </p>
        <p className="muted">
          Added {refresh?.added ?? 0} · updated {refresh?.updated ?? 0} · active {refresh?.totalActive ?? board.listings.length}
          {refresh?.error ? ` · ${refresh.error}` : ""}
        </p>
        <p className="muted">
          FestApply {refresh?.festapplyOk || board.sources.festapply?.ok ? "succeeded" : "not confirmed"} · Eventeny{" "}
          {refresh?.eventenyOk || board.sources.eventeny?.ok ? "succeeded" : "not confirmed"} · last updated{" "}
          {formatWhen(board.lastUpdated)}
        </p>
        <AdminActions sendMode={digest.sendMode} />
      </div>

      <div className="panel" style={{ padding: 18, marginBottom: 16 }}>
        <h2>Weekly closing-soon digest</h2>
        <p className="muted">
          {digest.listingCount} calls closing in the next 14 days · {digest.sendMode === "resend" ? "Resend is connected" : "preview only until Resend is connected"}
          {digest.lastSendStatus ? ` · last attempt: ${digest.lastSendStatus}` : ""}
        </p>
        <p><strong>{digest.subject}</strong></p>
        <pre className="digest-preview">{digest.text}</pre>
      </div>

      <div className="panel" style={{ padding: 18, marginBottom: 16, overflowX: "auto" }}>
        <h2>Recent newsletter signups</h2>
        <table className="table">
          <thead><tr><th>When</th><th>Email</th><th>Region</th><th>Vendor type</th></tr></thead>
          <tbody>
            {recentNewsletter.length === 0 ? (
              <tr><td colSpan={4}>No signups yet.</td></tr>
            ) : recentNewsletter.map((row, index) => (
              <tr key={`${row.email}-${index}`}>
                <td>{formatWhen(row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at))}</td>
                <td>{row.email}</td>
                <td>{row.region || "Any"}</td>
                <td>{row.vendor_type || "Any"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel" style={{ padding: 18, marginBottom: 16, overflowX: "auto" }}>
        <h2>Recent event submissions and inquiries</h2>
        <table className="table">
          <thead><tr><th>When</th><th>Event</th><th>City</th><th>Plan</th><th>Email</th></tr></thead>
          <tbody>
            {recentOrganizers.length === 0 ? (
              <tr><td colSpan={5}>No submissions yet.</td></tr>
            ) : recentOrganizers.map((row, index) => (
              <tr key={`${row.email}-${index}`}>
                <td>{formatWhen(row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at))}</td>
                <td>{row.event_name}</td>
                <td>{row.city}</td>
                <td>{row.plan}</td>
                <td>{row.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel" style={{ padding: 18, overflowX: "auto" }}>
        <h2>Recent Pro waitlist</h2>
        <table className="table">
          <thead><tr><th>When</th><th>Email</th><th>City</th><th>Category</th></tr></thead>
          <tbody>
            {recentPro.length === 0 ? (
              <tr><td colSpan={4}>No waitlist signups yet.</td></tr>
            ) : recentPro.map((row, index) => (
              <tr key={`${row.email}-${index}`}>
                <td>{formatWhen(row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at))}</td>
                <td>{row.email}</td>
                <td>{row.city || "Any"}</td>
                <td>{row.category || "Any"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
