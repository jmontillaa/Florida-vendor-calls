import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { loadBoard } from "@/lib/board";
import { callPath, cityPath, regionPath } from "@/lib/slugs";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const board = await loadBoard();
  const lastModified = board.lastUpdated ? new Date(board.lastUpdated) : new Date();
  const pages = ["/", "/newsletter", "/organizers", "/pro", "/cities"].map((path) => ({
    url: `${BRAND.url}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: "daily" as const,
    priority: path === "/" ? 1 : 0.7,
  }));

  const cities = [...new Set(board.listings.map((listing) => listing.city))].sort();
  const regions = [...new Set(board.listings.map((listing) => listing.region))].sort();

  return [
    ...pages,
    ...cities.map((city) => ({
      url: `${BRAND.url}${cityPath(city)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...regions.map((region) => ({
      url: `${BRAND.url}${regionPath(region)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.75,
    })),
    ...board.listings.map((listing) => ({
      url: `${BRAND.url}${callPath(listing)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}
