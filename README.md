# Florida Vendor Calls

Public site: https://floridavendorcalls.com
Contact: hello@floridavendorcalls.com

Searchable directory of real Florida craft fairs, markets, and festivals that are currently accepting vendor applications.

## Local preview

```bash
npm install
node scripts/refresh-events.mjs
env -u DATABASE_URL npm run dev
```

The directory reads `data/listings.json`. Newsletter, organizer, and Pro waitlist submissions are stored in local PGlite (`.pglite/`) unless `DATABASE_URL` is set.

## Daily refresh

```bash
node scripts/refresh-events.mjs
node scripts/seed-listings.mjs
```

The refresh script:

1. Reads FestApply's public Florida directory and each public event page.
2. Reads Eventeny's public events sitemap, then Eventeny's public Florida vendor-application listing.
3. Keeps only upcoming Florida events with an open application.
4. Stores factual fields only: name, dates, city, region, category, booth fee when stated, deadline when stated, source name, and the official apply URL.
5. Upserts `data/listings.json` so a daily job can re-run cleanly.

Example cron:

```cron
15 6 * * * cd /path/to/florida-vendor-call-board && node scripts/refresh-events.mjs && node scripts/seed-listings.mjs
```

## Stripe later

Paid organizer options are saved in preview mode. No card numbers are collected. To wire Checkout later, set:

- `STRIPE_SECRET_KEY`
- `STRIPE_PRICE_FEATURED_LISTING`
- `STRIPE_PRICE_NEWSLETTER_SPONSOR`
