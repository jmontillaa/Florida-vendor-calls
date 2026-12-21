import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "./db";
import { floridaToday } from "./listing-format";
import type { Listing, ListingsFile } from "./types";

const STALE_MS = 24 * 60 * 60 * 1000;
const LOCK_MS = 30 * 60 * 1000;

export type RefreshSummary = {
  startedAt: string;
  finishedAt: string | null;
  added: number;
  updated: number;
  totalActive: number;
  festapplyOk: boolean;
  eventenyOk: boolean;
  error: string | null;
  trigger: string;
};

function runRefreshScript(outPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["scripts/refresh-events.mjs", "--out", outPath], {
      cwd: process.cwd(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error("Refresh timed out"));
    }, 15 * 60 * 1000);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || `Refresh exited with code ${code}`));
    });
  });
}

async function acquireLock(trigger: string): Promise<boolean> {
  await sql(
    `insert into refresh_lock (id, locked_at, locked_by)
     values (1, null, null)
     on conflict (id) do nothing`,
  );
  const rows = await sql<{ id: number }>(
    `update refresh_lock
     set locked_at = now(), locked_by = $1
     where id = 1
       and (locked_at is null or locked_at < now() - interval '30 minutes')
     returning id`,
    [trigger],
  );
  return rows.length > 0;
}

async function releaseLock(): Promise<void> {
  await sql(`update refresh_lock set locked_at = null, locked_by = null where id = 1`);
}

export async function latestRefresh(): Promise<RefreshSummary | null> {
  const rows = await sql<{
    started_at: string | Date;
    finished_at: string | Date | null;
    added_count: number | null;
    updated_count: number | null;
    active_count: number | null;
    listing_count: number | null;
    festapply_ok: boolean | null;
    eventeny_ok: boolean | null;
    error: string | null;
    trigger: string | null;
  }>(
    `select started_at, finished_at, added_count, updated_count, active_count, listing_count,
            festapply_ok, eventeny_ok, error, trigger
     from refresh_runs
     order by started_at desc
     limit 1`,
  );
  const row = rows[0];
  if (!row) return null;
  const stamp = (value: string | Date | null) =>
    value instanceof Date ? value.toISOString() : value ? String(value) : null;
  return {
    startedAt: stamp(row.started_at) || new Date().toISOString(),
    finishedAt: stamp(row.finished_at),
    added: Number(row.added_count ?? 0),
    updated: Number(row.updated_count ?? 0),
    totalActive: Number(row.active_count ?? row.listing_count ?? 0),
    festapplyOk: Boolean(row.festapply_ok),
    eventenyOk: Boolean(row.eventeny_ok),
    error: row.error,
    trigger: row.trigger || "unknown",
  };
}

async function upsertListings(listings: Listing[]): Promise<{ added: number; updated: number; active: number }> {
  const existing = await sql<{ id: string }>("select id from listings");
  const known = new Set(existing.map((row) => row.id));
  const incoming = new Set(listings.map((listing) => listing.id));
  let added = 0;
  let updated = 0;

  for (const listing of listings) {
    if (known.has(listing.id)) updated += 1;
    else added += 1;
    await sql(
      `insert into listings (
         id, name, start_date, end_date, city, region, category, booth_fee, booth_fee_amount,
         application_deadline, source_name, source_url, apply_url, featured, first_seen_at, updated_at, active
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, coalesce($15::timestamptz, now()), now(), true)
       on conflict (id) do update set
         name = excluded.name,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         city = excluded.city,
         region = excluded.region,
         category = excluded.category,
         booth_fee = excluded.booth_fee,
         booth_fee_amount = excluded.booth_fee_amount,
         application_deadline = excluded.application_deadline,
         source_name = excluded.source_name,
         source_url = excluded.source_url,
         apply_url = excluded.apply_url,
         featured = excluded.featured,
         updated_at = now(),
         active = true`,
      [
        listing.id,
        listing.name,
        listing.startDate,
        listing.endDate,
        listing.city,
        listing.region,
        listing.category,
        listing.boothFee,
        listing.boothFeeAmount,
        listing.applicationDeadline,
        listing.sourceName,
        listing.sourceUrl,
        listing.applyUrl,
        Boolean(listing.featured),
        listing.firstSeenAt ?? null,
      ],
    );
  }

  const today = floridaToday();
  const missing = [...known].filter((id) => !incoming.has(id));
  for (const id of missing) {
    await sql(
      `update listings
       set active = false, updated_at = now()
       where id = $1
         and (end_date < $2 or (application_deadline is not null and application_deadline < $2))`,
      [id, today],
    );
  }

  await sql(
    `update listings
     set active = false
     where active = true
       and (end_date < $1 or (application_deadline is not null and application_deadline < $1) or name ilike '%cancel%')`,
    [today],
  );
  await sql(
    `update listings
     set active = true
     where active = false
       and end_date >= $1
       and (application_deadline is null or application_deadline >= $1)
       and name not ilike '%cancel%'`,
    [today],
  );
  const active = await sql<{ count: number }>("select count(*)::int as count from listings where active = true");
  return { added, updated, active: Number(active[0]?.count ?? 0) };
}

export async function refreshBoard(trigger: string): Promise<RefreshSummary> {
  const locked = await acquireLock(trigger);
  if (!locked) {
    const current = await latestRefresh();
    return (
      current ?? {
        startedAt: new Date().toISOString(),
        finishedAt: null,
        added: 0,
        updated: 0,
        totalActive: 0,
        festapplyOk: false,
        eventenyOk: false,
        error: "A refresh is already running.",
        trigger,
      }
    );
  }

  const startedAt = new Date().toISOString();
  const run = await sql<{ id: number }>(
    `insert into refresh_runs (started_at, trigger) values (now(), $1) returning id`,
    [trigger],
  );
  const runId = run[0]?.id;
  const outPath = join(tmpdir(), `fvc-listings-${Date.now()}.json`);

  try {
    await runRefreshScript(outPath);
    const payload = JSON.parse(await readFile(outPath, "utf8")) as ListingsFile;
    if (!payload.listings || payload.listings.length < 25) {
      throw new Error(`Refresh kept only ${payload.listings?.length ?? 0} listings`);
    }
    const counts = await upsertListings(payload.listings);
    await sql(
      `update refresh_runs
       set finished_at = now(),
           listing_count = $2,
           added_count = $3,
           updated_count = $4,
           active_count = $5,
           festapply_ok = $6,
           eventeny_ok = $7,
           notes = $8,
           error = null
       where id = $1`,
      [
        runId,
        payload.listings.length,
        counts.added,
        counts.updated,
        counts.active,
        Boolean(payload.sources?.festapply?.ok),
        Boolean(payload.sources?.eventeny?.ok),
        `Refreshed ${payload.listings.length} listings`,
      ],
    );
    return {
      startedAt,
      finishedAt: new Date().toISOString(),
      added: counts.added,
      updated: counts.updated,
      totalActive: counts.active,
      festapplyOk: Boolean(payload.sources?.festapply?.ok),
      eventenyOk: Boolean(payload.sources?.eventeny?.ok),
      error: null,
      trigger,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Refresh failed";
    if (runId) {
      await sql(
        `update refresh_runs set finished_at = now(), error = $2, notes = $2 where id = $1`,
        [runId, message],
      );
    }
    return {
      startedAt,
      finishedAt: new Date().toISOString(),
      added: 0,
      updated: 0,
      totalActive: 0,
      festapplyOk: false,
      eventenyOk: false,
      error: message,
      trigger,
    };
  } finally {
    await releaseLock().catch(() => undefined);
  }
}

export async function maybeRefreshIfStale(): Promise<void> {
  const latest = await latestRefresh().catch(() => null);
  const finished = latest?.finishedAt ? Date.parse(latest.finishedAt) : NaN;
  const stale = !Number.isFinite(finished) || Date.now() - finished > STALE_MS;
  if (!stale) return;
  void refreshBoard("stale-check").catch(() => undefined);
}
