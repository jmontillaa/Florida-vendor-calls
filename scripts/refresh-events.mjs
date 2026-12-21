#!/usr/bin/env node
/**
 * Refresh Florida vendor-call listings from public sources.
 *
 * Usage:
 *   node scripts/refresh-events.mjs
 *   node scripts/refresh-events.mjs --if-stale
 *
 * Daily job example:
 *   15 6 * * * cd /path/to/app && node scripts/refresh-events.mjs
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const outIndex = process.argv.indexOf("--out");
const DATA_PATH = outIndex >= 0 && process.argv[outIndex + 1]
  ? process.argv[outIndex + 1]
  : join(ROOT, "data", "listings.json");
const USER_AGENT =
  "FloridaVendorCalls/1.0 (+https://floridavendorcalls.com; public directory refresh)";
const FESTAPPLY_DIR = "https://festapply.showapplications.com/art-festivals/florida";
const EVENTENY_SITEMAP = "https://www.eventeny.com/sitemap/events.xml";
const EVENTENY_APPS = "https://www.eventeny.com/funcs/event/applications-2021-02-15.php";

const args = new Set(process.argv.slice(2));

const CITY_REGION = {
  orlando: "Central FL / Orlando",
  kissimmee: "Central FL / Orlando",
  "winter park": "Central FL / Orlando",
  "winter garden": "Central FL / Orlando",
  "lake nona": "Central FL / Orlando",
  sanford: "Central FL / Orlando",
  deltona: "Central FL / Orlando",
  deland: "Central FL / Orlando",
  ocala: "Central FL / Orlando",
  "the villages": "Central FL / Orlando",
  clermont: "Central FL / Orlando",
  leesburg: "Central FL / Orlando",
  "mount dora": "Central FL / Orlando",
  "mt dora": "Central FL / Orlando",
  apopka: "Central FL / Orlando",
  oviedo: "Central FL / Orlando",
  "altamonte springs": "Central FL / Orlando",
  lakeland: "Central FL / Orlando",
  "winter haven": "Central FL / Orlando",
  "haines city": "Central FL / Orlando",
  "davenport": "Central FL / Orlando",
  "celebration": "Central FL / Orlando",
  "st cloud": "Central FL / Orlando",
  "saint cloud": "Central FL / Orlando",
  melbourne: "Central FL / Orlando",
  "palm bay": "Central FL / Orlando",
  "cocoa": "Central FL / Orlando",
  "cocoa beach": "Central FL / Orlando",
  "titusville": "Central FL / Orlando",
  "rockledge": "Central FL / Orlando",
  "viera": "Central FL / Orlando",
  tampa: "Tampa Bay",
  "st petersburg": "Tampa Bay",
  "st petersburg beach": "Tampa Bay",
  "saint petersburg": "Tampa Bay",
  "st pete": "Tampa Bay",
  clearwater: "Tampa Bay",
  "clearwater beach": "Tampa Bay",
  largo: "Tampa Bay",
  dunedin: "Tampa Bay",
  "palm harbor": "Tampa Bay",
  "tarpon springs": "Tampa Bay",
  "new port richey": "Tampa Bay",
  "port richey": "Tampa Bay",
  "wesley chapel": "Tampa Bay",
  "brandon": "Tampa Bay",
  "plant city": "Tampa Bay",
  "riverview": "Tampa Bay",
  "bradenton": "Tampa Bay",
  "bradenton beach": "Tampa Bay",
  "anna maria": "Tampa Bay",
  "anna maria island": "Tampa Bay",
  "holmes beach": "Tampa Bay",
  "longboat key": "Southwest FL",
  sarasota: "Southwest FL",
  venice: "Southwest FL",
  "pinellas park": "Tampa Bay",
  "gulfport": "Tampa Bay",
  "safety harbor": "Tampa Bay",
  "oldsmar": "Tampa Bay",
  "seminole": "Tampa Bay",
  "largo": "Tampa Bay",
  miami: "South FL",
  "miami beach": "South FL",
  "coral gables": "South FL",
  hialeah: "South FL",
  "fort lauderdale": "South FL",
  "ft lauderdale": "South FL",
  "ft. lauderdale": "South FL",
  hollywood: "South FL",
  "pompano beach": "South FL",
  "boca raton": "South FL",
  "delray beach": "South FL",
  "boynton beach": "South FL",
  "west palm beach": "South FL",
  "palm beach": "South FL",
  "palm beach gardens": "South FL",
  jupiter: "South FL",
  "stuart": "South FL",
  "port st lucie": "South FL",
  "port saint lucie": "South FL",
  "fort pierce": "South FL",
  "vero beach": "South FL",
  "sebastian": "South FL",
  "jupiter": "South FL",
  "wellington": "South FL",
  "royal palm beach": "South FL",
  "lake worth": "South FL",
  "lake worth beach": "South FL",
  "coral springs": "South FL",
  "plantation": "South FL",
  "sunrise": "South FL",
  "davie": "South FL",
  "homestead": "South FL",
  "key west": "South FL",
  "key largo": "South FL",
  marathon: "South FL",
  islamorada: "South FL",
  "hobe sound": "South FL",
  "palm city": "South FL",
  jacksonville: "North FL",
  "jacksonville beach": "North FL",
  "ponte vedra": "North FL",
  "ponte vedra beach": "North FL",
  "st augustine": "North FL",
  "saint augustine": "North FL",
  "st augustine beach": "North FL",
  "fernandina beach": "North FL",
  "amelia island": "North FL",
  gainesville: "North FL",
  "orange park": "North FL",
  "fleming island": "North FL",
  "green cove springs": "North FL",
  "palatka": "North FL",
  "lake city": "North FL",
  tallahassee: "North FL",
  arcadia: "Southwest FL",
  sebring: "Central FL / Orlando",
  brooksville: "Tampa Bay",
  "dade city": "Tampa Bay",
  zephyrhills: "Tampa Bay",
  "lakewood ranch": "Tampa Bay",
  palmetto: "Tampa Bay",
  "new smyrna beach": "Central FL / Orlando",
  "palm coast": "North FL",
  "crescent city": "North FL",
  "live oak": "North FL",
  steinhatchee: "North FL",
  suwannee: "North FL",
  "white springs": "North FL",
  eustis: "Central FL / Orlando",
  wildwood: "Central FL / Orlando",
  "floral city": "Central FL / Orlando",
  "weeki wachee": "Tampa Bay",
  "temple terrace": "Tampa Bay",
  auburndale: "Central FL / Orlando",
  mcintosh: "North FL",
  "lake helen": "Central FL / Orlando",
  grant: "Central FL / Orlando",
  "everglades city": "Southwest FL",
  "big pine key": "South FL",
  tavernier: "South FL",
  pinecrest: "South FL",
  "daytona beach shores": "Central FL / Orlando",
  "daytona beach": "Central FL / Orlando",
  "ormond beach": "Central FL / Orlando",
  "port orange": "Central FL / Orlando",
  "defuniak springs": "Panhandle",
  "port st joe": "Panhandle",
  "crystal river": "Tampa Bay",
  homosassa: "Tampa Bay",
  "beverly hills": "Tampa Bay",
  "deerfield beach": "South FL",
  greenacres: "South FL",
  "juno beach": "South FL",
  "wilton manors": "South FL",
  labelle: "Southwest FL",
  tavares: "Central FL / Orlando",
  umatilla: "Central FL / Orlando",
  altoona: "Central FL / Orlando",
  windermere: "Central FL / Orlando",
  "ft, pierce": "South FL",
  "jensen beach": "South FL",
  bartow: "Central FL / Orlando",
  fellsmere: "South FL",
  "ft pierce": "South FL",
  "fort pierce": "South FL",
  sarasota: "Southwest FL",
  venice: "Southwest FL",
  "north port": "Southwest FL",
  "starke": "North FL",
  "middleburg": "North FL",
  "yulee": "North FL",
  "naples": "Southwest FL",
  "marco island": "Southwest FL",
  "fort myers": "Southwest FL",
  "ft myers": "Southwest FL",
  "ft. myers": "Southwest FL",
  "cape coral": "Southwest FL",
  "bonita springs": "Southwest FL",
  "estero": "Southwest FL",
  "punta gorda": "Southwest FL",
  "port charlotte": "Southwest FL",
  "englewood": "Southwest FL",
  "north port": "Southwest FL",
  "fort myers beach": "Southwest FL",
  "sanibel": "Southwest FL",
  "captiva": "Southwest FL",
  "punta gorda": "Southwest FL",
  pensacola: "Panhandle",
  "pensacola beach": "Panhandle",
  destin: "Panhandle",
  "fort walton beach": "Panhandle",
  "ft walton beach": "Panhandle",
  "panama city": "Panhandle",
  "panama city beach": "Panhandle",
  "navarre": "Panhandle",
  "crestview": "Panhandle",
  "niceville": "Panhandle",
  "santa rosa beach": "Panhandle",
  "seaside": "Panhandle",
  "30a": "Panhandle",
  "apalachicola": "Panhandle",
  "marianna": "Panhandle",
  "milton": "Panhandle",
};

function floridaNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
}

function floridaTodayIso() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts;
}

const NAMED_ENTITIES = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  ntilde: "ñ",
  Ntilde: "Ñ",
  eacute: "é",
  aacute: "á",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
};

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_ENTITIES[name] ?? NAMED_ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCity(city) {
  return decodeEntities(city)
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function regionForCity(city, areaHint = "") {
  const key = normalizeCity(city).toLowerCase();
  if (CITY_REGION[key]) return CITY_REGION[key];
  for (const [name, region] of Object.entries(CITY_REGION)) {
    if (key.includes(name.trim())) return region;
  }

  const hint = areaHint.toLowerCase();
  if (hint.includes("panhandle") || hint.includes("northwest")) return "Panhandle";
  if (hint.includes("southwest") || hint.includes("swfl")) return "Southwest FL";
  if (hint.includes("southeast") || hint.includes("south florida") || hint.includes("keys")) return "South FL";
  if (hint.includes("tampa") || hint.includes("west central") || hint.includes("suncoast")) return "Tampa Bay";
  if (hint.includes("northeast") || hint.includes("north florida") || hint.includes("first coast")) return "North FL";
  if (hint.includes("central")) return "Central FL / Orlando";

  return "Central FL / Orlando";
}

function categorize(name, extra = "") {
  const title = name.toLowerCase();
  if (/\bcraft\b/.test(title) && !/\bart\b/.test(title)) return "Craft Fair";
  const text = `${name} ${extra}`.toLowerCase();
  if (/(farmer|farmers market|green market|night market|saturday market|sunday market)/.test(text)) {
    return "Farmers / Night Market";
  }
  if (/(food truck|food fest|seafood|taco|bbq|barbecue|wine|beer|street fest|flavor fest|taste of)/.test(text)) {
    return "Food & Street Festival";
  }
  if (/(\bfine art\b|art festival|art fair|art show|art walk|juried art|arts festival|festival of the arts)/.test(text)) {
    return "Art Festival";
  }
  if (/(holiday|christmas|jingle|halloween|seasonal|pop-up|popup|pop up|valentine|easter)/.test(text)) {
    return "Seasonal / Pop-Up";
  }
  if (/(craft|maker|handmade|artisan|bazaar|vendor market|collectorfest|collectible|antique)/.test(text)) {
    return "Craft Fair";
  }
  if (/\bmarket\b/.test(text)) return "Farmers / Night Market";
  if (/\bart\b/.test(text)) return "Art Festival";
  return "Craft Fair";
}

function isoDate(value) {
  if (!value) return null;
  const text = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}

function unixToIsoDate(seconds, timeZone = "America/New_York") {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(n * 1000));
}

function isSafeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function fetchText(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 25000);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "user-agent": USER_AGENT,
        accept: options.accept ?? "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        ...(options.headers ?? {}),
      },
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${url}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let index = 0;
  async function run() {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = re.exec(html))) {
    try {
      blocks.push(JSON.parse(match[1]));
    } catch {
      // Ignore malformed blocks; source pages sometimes include trailing commas.
    }
  }
  return blocks;
}

function flattenJsonLd(blocks) {
  const out = [];
  for (const block of blocks) {
    if (Array.isArray(block)) out.push(...block);
    else if (block && typeof block === "object") out.push(block);
  }
  return out;
}

function pageText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  );
}

function parseFestApplyBoothFee(text) {
  const boothSection = text.match(/Booth Fees and Sizes(.{0,500})/i)?.[1] ?? "";
  const fees = [...boothSection.matchAll(/Fee:\s*\$([0-9][0-9,]*(?:\.\d{2})?)/gi)].map((m) =>
    Number(m[1].replace(/,/g, "")),
  );
  if (fees.length) {
    const min = Math.min(...fees);
    const max = Math.max(...fees);
    if (min === 0 && max === 0) return { label: "Free", amount: 0 };
    if (min === max) return { label: `$${min.toLocaleString("en-US")}`, amount: min };
    return { label: `From $${min.toLocaleString("en-US")}`, amount: min };
  }
  const commission = text.match(/Space price:\s*([^.]{8,140})/i);
  if (commission) {
    const label = decodeEntities(commission[1]);
    return { label: label.length <= 90 ? label : "See application", amount: null };
  }
  return { label: "See application", amount: null };
}

function parseEventenyBoothFee(blocks) {
  const offers = [];
  for (const block of flattenJsonLd(blocks)) {
    const list = Array.isArray(block.offers) ? block.offers : block.offers ? [block.offers] : [];
    for (const offer of list) {
      if (offer && offer.price != null && offer.price !== "") {
        const amount = Number(offer.price);
        if (Number.isFinite(amount)) offers.push(amount);
      }
    }
  }
  if (!offers.length) return { label: "See application", amount: null };
  const min = Math.min(...offers);
  const max = Math.max(...offers);
  if (max === 0) return { label: "Free", amount: 0 };
  if (min === 0) return { label: "From free", amount: 0 };
  if (min === max) return { label: `$${min.toLocaleString("en-US")}`, amount: min };
  return { label: `From $${min.toLocaleString("en-US")}`, amount: min };
}

function listingId(source, key) {
  return `${source}:${key}`;
}

function isFloridaRegion(value) {
  const region = String(value ?? "").trim().toUpperCase();
  return region === "FL" || region === "FLORIDA";
}

function isUpcoming(startDate, endDate, today) {
  if (!startDate || !endDate || endDate < today) return false;
  if (startDate >= today) return true;
  const spanDays = (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000;
  return startDate <= today && spanDays <= 21;
}

function deadlineOpen(deadline, today) {
  if (!deadline) return true;
  return deadline >= today;
}

async function refreshFestApply(today) {
  const html = await fetchText(FESTAPPLY_DIR);
  const ids = [...new Set([...html.matchAll(/href="\/events\/([a-f0-9-]{36})"/g)].map((m) => m[1]))];
  if (!ids.length) throw new Error("FestApply directory returned no event links");

  const listings = [];
  let fetched = 0;
  let kept = 0;
  await mapPool(ids, 4, async (id) => {
    const url = `https://festapply.showapplications.com/events/${id}`;
    try {
      const page = await fetchText(url);
      fetched += 1;
      const event = flattenJsonLd(extractJsonLd(page)).find((block) => block["@type"] === "Event");
      if (!event) return;
      const address = event.location?.address ?? {};
      if (!isFloridaRegion(address.addressRegion)) return;
      const start = isoDate(event.startDate);
      const end = isoDate(event.endDate) ?? start;
      if (!start || !isUpcoming(start, end, today)) return;
      const offers = event.offers ?? {};
      const availability = String(offers.availability ?? "");
      const text = pageText(page);
      if (/Applications Closed|Deadline Date Has Passed|SoldOut/i.test(`${availability} ${text}`)) return;
      const deadline = isoDate(offers.validThrough) ?? isoDate(text.match(/Application deadline:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1]?.replace(/(\d{2})\/(\d{2})\/(\d{4})/, "$3-$1-$2"));
      if (!deadlineOpen(deadline, today)) return;
      const city = normalizeCity(address.addressLocality || "");
      if (!city) return;
      const area = text.match(/Area:\s*([^·]+)/i)?.[1] ?? text.match(/Area\s+([A-Za-z ]+Florida)/i)?.[1] ?? "";
      const fee = parseFestApplyBoothFee(text);
      const name = decodeEntities(event.name);
      if (/cancel/i.test(name)) return;
      listings.push({
        id: listingId("festapply", id),
        name,
        startDate: start,
        endDate: end,
        city,
        region: regionForCity(city, area),
        category: categorize(name, `${text.slice(0, 400)} ${event.description ?? ""}`),
        boothFee: fee.label,
        boothFeeAmount: fee.amount,
        applicationDeadline: deadline,
        sourceName: "FestApply",
        sourceUrl: url,
        applyUrl: url,
        featured: false,
      });
      kept += 1;
    } catch (error) {
      console.warn(`festapply skip ${id}: ${error.message}`);
    }
  });

  return { listings, fetched, kept, discovered: ids.length };
}

async function loadEventenySitemap() {
  const xml = await fetchText(EVENTENY_SITEMAP, { accept: "application/xml,text/xml,*/*" });
  const urls = [...xml.matchAll(/https:\/\/www\.eventeny\.com\/events\/[^<\s]+/g)].map((m) => m[0]);
  const byId = new Map();
  for (const url of urls) {
    const id = url.match(/-(\d+)\/?$/)?.[1];
    if (id) byId.set(id, url.endsWith("/") ? url : `${url}/`);
  }
  return { urls, byId };
}

async function fetchEventenyFloridaApplications() {
  const applications = [];
  let page = 1;
  let total = Infinity;
  while ((page - 1) * 50 < total && page <= 40) {
    const body = new URLSearchParams({
      post_type: "fetch_application_content",
      app_type: "vendor",
      page: String(page),
      limit: "50",
      query: "",
      location: "United States-Florida",
      date: "",
      price: "",
    });
    const raw = await fetchText(EVENTENY_APPS, {
      method: "POST",
      accept: "application/json,text/javascript,*/*",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "x-requested-with": "XMLHttpRequest",
        referer: "https://www.eventeny.com/events/applications/",
      },
      body,
    });
    const data = JSON.parse(raw);
    const batch = Array.isArray(data.applications) ? data.applications : [];
    total = Number(data.summary?.total_applications ?? batch.length);
    applications.push(...batch);
    if (!batch.length) break;
    page += 1;
  }
  return applications;
}

async function refreshEventeny(today) {
  const sitemap = await loadEventenySitemap();
  const applications = await fetchEventenyFloridaApplications();
  const byEvent = new Map();
  for (const app of applications) {
    if (String(app.state ?? "").toLowerCase() !== "florida") continue;
    if (String(app.virtual_only) === "1") continue;
    const eventId = String(app.event_id ?? "");
    if (!eventId) continue;
    const current = byEvent.get(eventId) ?? [];
    current.push(app);
    byEvent.set(eventId, current);
  }

  const listings = [];
  const eventIds = [...byEvent.keys()];
  await mapPool(eventIds, 4, async (eventId) => {
    const apps = byEvent.get(eventId);
    const openApps = apps.filter((app) => {
      const deadline = unixToIsoDate(app.deadline, app.timezone || "America/New_York");
      const start = unixToIsoDate(app.event_start, app.timezone || "America/New_York");
      const end = unixToIsoDate(app.event_end, app.timezone || "America/New_York");
      return isUpcoming(start, end, today) && deadlineOpen(deadline, today);
    });
    if (!openApps.length) return;
    openApps.sort((a, b) => Number(a.deadline || 0) - Number(b.deadline || 0));
    const primary = openApps[0];
    const sitemapUrl = sitemap.byId.get(eventId);
    const applyUrl = `https://www.eventeny.com/events/vendor/?id=${encodeURIComponent(primary.id)}`;
    if (!isSafeHttpUrl(applyUrl)) return;

    let fee = { label: "See application", amount: null };
    let city = normalizeCity(primary.city || "");
    let start = unixToIsoDate(primary.event_start, primary.timezone || "America/New_York");
    let end = unixToIsoDate(primary.event_end, primary.timezone || "America/New_York") ?? start;
    let name = decodeEntities(primary.event_name || primary.title || "");
    let verifiedFlorida = String(primary.state).toLowerCase() === "florida";

    try {
      const vendorHtml = await fetchText(applyUrl);
      const blocks = extractJsonLd(vendorHtml);
      fee = parseEventenyBoothFee(blocks);
      const event = flattenJsonLd(blocks).find((block) => block.startDate || block.location);
      if (event?.location?.address?.addressRegion) {
        verifiedFlorida = isFloridaRegion(event.location.address.addressRegion);
        city = normalizeCity(event.location.address.addressLocality || city);
      }
      if (event?.name) name = decodeEntities(event.name);
      start = isoDate(event?.startDate) ?? start;
      end = isoDate(event?.endDate) ?? end;
    } catch (error) {
      console.warn(`eventeny vendor page skip fee ${primary.id}: ${error.message}`);
    }

    if (!verifiedFlorida || !city || !start || !isUpcoming(start, end, today)) return;
    if (sitemapUrl) {
      try {
        const eventHtml = await fetchText(sitemapUrl);
        const event = flattenJsonLd(extractJsonLd(eventHtml)).find((block) => block.location || block.startDate);
        const region = event?.location?.address?.addressRegion;
        if (region && !isFloridaRegion(region)) return;
        if (event?.location?.address?.addressLocality) {
          city = normalizeCity(event.location.address.addressLocality);
        }
      } catch (error) {
        console.warn(`eventeny event page ${eventId}: ${error.message}`);
      }
    }

    const deadline = unixToIsoDate(primary.deadline, primary.timezone || "America/New_York");
    if (/cancel/i.test(name)) return;
    listings.push({
      id: listingId("eventeny", eventId),
      name,
      startDate: start,
      endDate: end,
      city,
      region: regionForCity(city),
      category: categorize(name, decodeEntities(primary.description || "")),
      boothFee: fee.label,
      boothFeeAmount: fee.amount,
      applicationDeadline: deadline,
      sourceName: "Eventeny",
      sourceUrl: sitemapUrl || applyUrl,
      applyUrl,
      featured: false,
    });
  });

  return {
    listings,
    sitemapCount: sitemap.urls.length,
    applicationCount: applications.length,
    eventCount: eventIds.length,
  };
}

function dedupe(listings) {
  const byKey = new Map();
  for (const listing of listings) {
    const key = `${listing.name.toLowerCase()}|${listing.city.toLowerCase()}|${listing.startDate}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, listing);
      continue;
    }
    const score = (item) =>
      (item.applicationDeadline ? 2 : 0) + (item.boothFee !== "See application" ? 1 : 0);
    if (score(listing) > score(existing)) byKey.set(key, listing);
  }
  return [...byKey.values()].sort((a, b) => {
    const ad = a.applicationDeadline ?? "9999-12-31";
    const bd = b.applicationDeadline ?? "9999-12-31";
    if (ad !== bd) return ad.localeCompare(bd);
    return a.startDate.localeCompare(b.startDate);
  });
}

async function readExisting() {
  try {
    return JSON.parse(await readFile(DATA_PATH, "utf8"));
  } catch {
    return null;
  }
}

async function main() {
  if (args.has("--if-stale")) {
    const existing = await readExisting();
    const ageMs = existing?.generatedAt ? Date.now() - Date.parse(existing.generatedAt) : Infinity;
    if (existing?.listings?.length >= 25 && ageMs < 20 * 60 * 60 * 1000) {
      console.log(`refresh: keeping ${existing.listings.length} listings from ${existing.generatedAt}`);
      return;
    }
  }

  const today = floridaTodayIso();
  const started = new Date().toISOString();
  const sources = {
    festapply: { ok: false, discovered: 0, fetched: 0, kept: 0, error: null },
    eventeny: { ok: false, sitemapCount: 0, applicationCount: 0, eventCount: 0, kept: 0, error: null },
  };

  let festListings = [];
  let eventenyListings = [];

  try {
    const fest = await refreshFestApply(today);
    festListings = fest.listings;
    sources.festapply = { ok: true, ...fest, listings: undefined, error: null };
    console.log(`FestApply: discovered ${fest.discovered}, kept ${fest.kept}`);
  } catch (error) {
    sources.festapply.error = error.message;
    console.error(`FestApply failed: ${error.message}`);
  }

  try {
    const eventeny = await refreshEventeny(today);
    eventenyListings = eventeny.listings;
    sources.eventeny = {
      ok: true,
      sitemapCount: eventeny.sitemapCount,
      applicationCount: eventeny.applicationCount,
      eventCount: eventeny.eventCount,
      kept: eventeny.listings.length,
      error: null,
    };
    console.log(
      `Eventeny: sitemap ${eventeny.sitemapCount}, applications ${eventeny.applicationCount}, kept ${eventeny.listings.length}`,
    );
  } catch (error) {
    sources.eventeny.error = error.message;
    console.error(`Eventeny failed: ${error.message}`);
  }

  const previous = await readExisting();
  const previousSeen = new Map((previous?.listings ?? []).map((listing) => [listing.id, listing.firstSeenAt]));
  const stamped = [...festListings, ...eventenyListings].map((listing) => ({
    ...listing,
    firstSeenAt: previousSeen.get(listing.id) || new Date().toISOString(),
  }));
  const listings = dedupe(stamped);
  if (listings.length < 25) {
    const existing = await readExisting();
    if (existing?.listings?.length >= 25) {
      console.error(
        `refresh: only ${listings.length} verified listings; keeping previous snapshot of ${existing.listings.length}`,
      );
      process.exitCode = 1;
      return;
    }
    throw new Error(`Refresh produced only ${listings.length} verified listings`);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    startedAt: started,
    asOfDate: today,
    sources,
    listings,
  };
  await mkdir(dirname(DATA_PATH), { recursive: true });
  await writeFile(DATA_PATH, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(`refresh: wrote ${listings.length} listings to ${DATA_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
