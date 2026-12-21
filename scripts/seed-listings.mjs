import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { postgresConfig } from "./pg-config.mjs";

const payload = JSON.parse(await readFile("data/listings.json", "utf8"));
const listings = payload.listings ?? [];
const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

async function applyLocalMigrations(db) {
  await db.exec("create table if not exists schema_migrations (name text primary key)");
  const done = new Set((await db.query("select name from schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir("migrations").catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files.filter((f) => !done.has(f))) {
    await db.transaction(async (tx) => {
      await tx.exec(await readFile(`migrations/${file}`, "utf8"));
      await tx.query("insert into schema_migrations (name) values ($1)", [file]);
    });
  }
}

async function withClient(fn) {
  if (databaseUrl) {
    const client = new pg.Client(postgresConfig(process.env.DATABASE_URL_UNPOOLED?.trim() || databaseUrl));
    await client.connect();
    try {
      return await fn({
        query: (text, params) => client.query(text, params),
      });
    } finally {
      await client.end();
    }
  }

  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  try {
    await applyLocalMigrations(db);
    return await fn({
      query: (text, params) => db.query(text, params),
    });
  } finally {
    await db.close();
  }
}

await withClient(async (db) => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const existing = await db.query("select id from listings");
  const known = new Set(existing.rows.map((row) => row.id));
  const incoming = new Set(listings.map((listing) => listing.id));
  let added = 0;
  let updated = 0;
  for (const listing of listings) {
    if (known.has(listing.id)) updated += 1;
    else added += 1;
    await db.query(
      `insert into listings (
        id, name, start_date, end_date, city, region, category, booth_fee, booth_fee_amount,
        application_deadline, source_name, source_url, apply_url, featured, updated_at, active
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now(), true)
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
      ],
    );
  }
  for (const id of [...known].filter((id) => !incoming.has(id))) {
    await db.query(
      `update listings
       set active = false, updated_at = now()
       where id = $1
         and (end_date < $2 or (application_deadline is not null and application_deadline < $2))`,
      [id, today],
    );
  }
  await db.query(
    `update listings
     set active = false
     where active = true
       and (end_date < $1 or (application_deadline is not null and application_deadline < $1) or name ilike '%cancel%')`,
    [today],
  );
  await db.query(
    `update listings
     set active = true
     where active = false
       and end_date >= $1
       and (application_deadline is null or application_deadline >= $1)
       and name not ilike '%cancel%'`,
    [today],
  );
  const active = await db.query("select count(*)::int as count from listings where active = true");
  await db.query(
    `insert into refresh_runs (
       finished_at, listing_count, added_count, updated_count, active_count,
       festapply_ok, eventeny_ok, notes, trigger
     ) values (now(), $1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      listings.length,
      added,
      updated,
      Number(active.rows[0]?.count ?? 0),
      Boolean(payload.sources?.festapply?.ok),
      Boolean(payload.sources?.eventeny?.ok),
      `Seeded from snapshot generated ${payload.generatedAt ?? "unknown"}`,
      "seed",
    ],
  );
  console.log(`seed: upserted ${listings.length} listings`);
});
