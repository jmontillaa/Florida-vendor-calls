export const REGIONS = [
  "Central FL / Orlando",
  "Tampa Bay",
  "South FL",
  "North FL",
  "Southwest FL",
  "Panhandle",
] as const;

export const CATEGORIES = [
  "Craft Fair",
  "Art Festival",
  "Farmers / Night Market",
  "Food & Street Festival",
  "Seasonal / Pop-Up",
] as const;

export const VENDOR_TYPES = [
  "Handmade / craft",
  "Fine art",
  "Food / food truck",
  "Farm / grower",
  "Retail / boutique",
  "Other",
] as const;

export type Region = (typeof REGIONS)[number];
export type Category = (typeof CATEGORIES)[number];

export type Listing = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  city: string;
  region: Region | string;
  category: Category | string;
  boothFee: string;
  boothFeeAmount: number | null;
  applicationDeadline: string | null;
  sourceName: string;
  sourceUrl: string;
  applyUrl: string;
  featured: boolean;
  firstSeenAt?: string;
};

export type ListingsFile = {
  generatedAt: string;
  asOfDate: string;
  sources: {
    festapply?: { ok?: boolean; kept?: number; discovered?: number; error?: string | null };
    eventeny?: { ok?: boolean; kept?: number; applicationCount?: number; error?: string | null };
  };
  listings: Listing[];
};
