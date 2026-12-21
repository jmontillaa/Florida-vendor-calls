import { sql } from "./db";
import { floridaToday } from "./listing-format";
import { loadListingsFile } from "./listings";
import type { Listing, ListingsFile } from "./types";

type ListingRow = {
  id: string;
  name: string;
  start_date: string | Date;
  end_date: string | Date;
  city: string;
  region: string;
  category: string;
  booth_fee: string;
  booth_fee_amount: string | number | null;
  application_deadline: string | Date | null;
  source_name: string;
  source_url: string;
  apply_url: string;
  featured: boolean;
  first_seen_at: string | Date | null;
};

function isoDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function isoStamp(value: string | Date | null | undefined): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function fromRow(row: ListingRow): Listing {
  return {
    id: row.id,
    name: row.name,
    startDate: isoDate(row.start_date) ?? "",
    endDate: isoDate(row.end_date) ?? "",
    city: row.city,
    region: row.region,
    category: row.category,
    boothFee: row.booth_fee,
    boothFeeAmount: row.booth_fee_amount == null ? null : Number(row.booth_fee_amount),
    applicationDeadline: isoDate(row.application_deadline),
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    applyUrl: row.apply_url,
    featured: Boolean(row.featured),
    firstSeenAt: isoStamp(row.first_seen_at),
  };
}

export type BoardSnapshot = {
  listings: Listing[];
  lastUpdated: string;
  asOfDate: string;
  sources: ListingsFile["sources"];
};

export async function loadBoard(): Promise<BoardSnapshot> {
  const today = floridaToday();
  try {
    const rows = await sql<ListingRow>(
      `select id, name, start_date, end_date, city, region, category, booth_fee, booth_fee_amount,
              application_deadline, source_name, source_url, apply_url, featured, first_seen_at
       from listings
       where active = true
         and end_date >= $1
         and (application_deadline is null or application_deadline >= $1)
       order by application_deadline nulls last, start_date, name`,
      [today],
    );
    const latest = await sql<{ finished_at: string | Date | null; notes: string | null }>(
      `select finished_at, notes
       from refresh_runs
       where finished_at is not null and error is null
       order by finished_at desc
       limit 1`,
    );
    if (rows.length > 0) {
      const file = await loadListingsFile().catch(() => null);
      return {
        listings: rows.map(fromRow),
        lastUpdated: isoStamp(latest[0]?.finished_at) || file?.generatedAt || new Date().toISOString(),
        asOfDate: today,
        sources: file?.sources ?? {},
      };
    }
  } catch {
    // Fall back to the build snapshot if the database is not ready yet.
  }

  const file = await loadListingsFile();
  return {
    listings: (file.listings ?? []).filter(
      (listing) => listing.endDate >= today && (!listing.applicationDeadline || listing.applicationDeadline >= today),
    ),
    lastUpdated: file.generatedAt,
    asOfDate: file.asOfDate || today,
    sources: file.sources ?? {},
  };
}
