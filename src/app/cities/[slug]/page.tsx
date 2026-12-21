import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { loadBoard } from "@/lib/board";
import { deadlineBadge, formatDateRange } from "@/lib/listing-format";
import { callPath, cityPath, citySlug } from "@/lib/slugs";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

async function cityListings(slug: string) {
  const board = await loadBoard();
  const listings = board.listings.filter((listing) => citySlug(listing.city) === slug);
  const city = listings[0]?.city;
  return { city, listings };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { city, listings } = await cityListings(slug);
  if (!city) return { title: "City not found" };
  const title = `${city} vendor calls and craft fair applications`;
  const description = `${listings.length} open vendor calls in ${city}, Florida, including craft fairs, markets, and festivals currently accepting applications.`;
  const canonical = `${BRAND.url}${cityPath(city)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: BRAND.name, type: "website" },
  };
}

export default async function CityPage({ params }: PageProps) {
  const { slug } = await params;
  const { city, listings } = await cityListings(slug);
  if (!city) notFound();

  return (
    <main className="shell section">
      <div className="kicker">{city} · Florida</div>
      <h1>{city} vendor calls</h1>
      <p className="lede">
        {listings.length} open applications for makers, artists, growers, and food vendors in {city}.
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
