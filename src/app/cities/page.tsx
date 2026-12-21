import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { loadBoard } from "@/lib/board";
import { cityPath, regionPath } from "@/lib/slugs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Florida vendor calls by city",
  description: "Browse open Florida vendor calls by city and region, including Orlando, Tampa, Miami, and Sarasota.",
  alternates: { canonical: `${BRAND.url}/cities` },
};

export default async function CitiesPage() {
  const board = await loadBoard();
  const cities = [...new Set(board.listings.map((listing) => listing.city))].sort();
  const regions = [...new Set(board.listings.map((listing) => listing.region))].sort();

  return (
    <main className="shell section">
      <div className="kicker">Florida markets</div>
      <h1>Vendor calls by city</h1>
      <p className="lede">
        Open craft fair, market, and festival applications grouped by Florida city and region.
      </p>
      <h2>Regions</h2>
      <div className="filter-row" style={{ margin: "12px 0 24px" }}>
        {regions.map((region) => (
          <Link key={region} className="chip" href={regionPath(region)}>{region}</Link>
        ))}
      </div>
      <h2>Cities</h2>
      <div className="filter-row" style={{ marginTop: 12 }}>
        {cities.map((city) => (
          <Link key={city} className="chip" href={cityPath(city)}>{city}</Link>
        ))}
      </div>
    </main>
  );
}
