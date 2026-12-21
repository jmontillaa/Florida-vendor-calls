import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Listing, ListingsFile } from "./types";

export {
  deadlineBadge,
  floridaToday,
  formatDateRange,
  isLowFee,
  isOpenNow,
} from "./listing-format";

export async function loadListingsFile(): Promise<ListingsFile> {
  const raw = await readFile(join(process.cwd(), "data", "listings.json"), "utf8");
  return JSON.parse(raw) as ListingsFile;
}

export async function loadListings(): Promise<Listing[]> {
  const file = await loadListingsFile();
  return file.listings ?? [];
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
