import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { loadBoard } from "@/lib/board";
import { deadlineBadge, formatDateRange } from "@/lib/listing-format";
import { callPath, cityPath, regionPath, regionSlug } from "@/lib/slugs";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

async function regionListings(slug: string) {
  const board = await loadBoard();
  const listings = board.listings.filter((listing) => regionSlug(listing.region) === slug);
  const region = listings[0]?.region;
  return { region, listings };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { region, listings } = await regionListings(slug);
  if (!region) return { title: "Region not found" };
  const title = `${region} vendor calls and craft fair applications`;
  const description = `${listings.length} open vendor calls in ${region}, Florida, currently accepting applications.`;
  const canonical = `${BRAND.url}${regionPath(region)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: BRAND.name, type: "website" },
  };
}

export default async function RegionPage({ params }: PageProps) {
  const { slug } = await params;
  const { region, listings } = await regionListings(slug);
  if (!region) notFound();

  return (
    <main className="shell section">
      <div className="kicker">{region}</div>
      <h1>{region} vendor calls</h1>
      <p className="lede">
        {listings.length} open applications across {region}.
      </p>
      <div className="grid" style={{ marginTop: 22 }}>
        {listings.map((listing) => (
          <article className="card" key={listing.id}>
            <div className="filter-row">
              <span className="tag">{listing.category}</span>
              <span className="badge">{deadlineBadge(listing.applicationDeadline)}</span>
            </div>
            <h2><Link href={callPath(listing)}>{listing.name}</Link></h2>
            <div className="meta">
              <span><Link href={cityPath(listing.city)}>{listing.city}</Link></span>
              <span>{formatDateRange(listing.startDate, listing.endDate)}</span>
              <span>Booth fee: {listing.boothFee}</span>
            </div>
            <div className="card-foot">
              <Link href={callPath(listing)}>Call details</Link>
              <a className="button" href={listing.applyUrl} target="_blank" rel="noopener noreferrer">
                Apply on {listing.sourceName}
              </a>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
