import type { Listing } from "./types";

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function callSlug(listing: Pick<Listing, "id" | "name" | "city">): string {
  const base = slugify(`${listing.name} ${listing.city}`) || "vendor-call";
  const idPart = slugify(listing.id.replace(":", "-"));
  return `${base}-${idPart}`;
}

export function citySlug(city: string): string {
  return slugify(city) || "florida";
}

export function regionSlug(region: string): string {
  return slugify(region) || "florida";
}

export function callPath(listing: Pick<Listing, "id" | "name" | "city">): string {
  return `/calls/${callSlug(listing)}`;
}

export function cityPath(city: string): string {
  return `/cities/${citySlug(city)}`;
}

export function regionPath(region: string): string {
  return `/regions/${regionSlug(region)}`;
}
