import type { Listing } from "./types";

export function floridaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function daysUntil(isoDate: string, today = floridaToday()): number {
  const start = Date.parse(`${today}T00:00:00Z`);
  const end = Date.parse(`${isoDate}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function formatDateRange(start: string, end: string): string {
  const startDate = new Date(`${start}T12:00:00Z`);
  const endDate = new Date(`${end}T12:00:00Z`);
  if (start === end) {
    return startDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  const sameYear = startDate.getUTCFullYear() === endDate.getUTCFullYear();
  const startLabel = startDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    timeZone: "UTC",
  });
  const endLabel = endDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${startLabel} – ${endLabel}`;
}

export function deadlineBadge(deadline: string | null, today = floridaToday()): string {
  if (!deadline) return "Open now";
  const days = daysUntil(deadline, today);
  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  return `Closes in ${days} days`;
}

export function isLowFee(listing: Listing): boolean {
  if (listing.boothFeeAmount === 0 || /^from free$/i.test(listing.boothFee) || /^free$/i.test(listing.boothFee)) {
    return true;
  }
  return typeof listing.boothFeeAmount === "number" && listing.boothFeeAmount > 0 && listing.boothFeeAmount <= 75;
}

export function isOpenNow(listing: Listing, today = floridaToday()): boolean {
  if (listing.endDate < today) return false;
  if (!listing.applicationDeadline) return true;
  return listing.applicationDeadline >= today;
}
