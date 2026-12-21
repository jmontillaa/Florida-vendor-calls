import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { loadBoard } from "@/lib/board";
import { deadlineBadge, formatDateRange } from "@/lib/listing-format";
import { callPath, callSlug, cityPath, regionPath } from "@/lib/slugs";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

async function listingForSlug(slug: string) {
  const board = await loadBoard();
  return board.listings.find((listing) => callSlug(listing) === slug) ?? null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await listingForSlug(slug);
  if (!listing) return { title: "Vendor call not found" };
  const title = `${listing.name} vendor applications in ${listing.city}`;
  const description = `${listing.name} in ${listing.city}, Florida is accepting vendor applications. ${listing.category}. Booth fee: ${listing.boothFee}. Apply through ${listing.sourceName}.`;
  const canonical = `${BRAND.url}${callPath(listing)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: BRAND.name,
      type: "website",
    },
  };
}

export default async function CallPage({ params }: PageProps) {
  const { slug } = await params;
  const listing = await listingForSlug(slug);
  if (!listing) notFound();

  const canonical = `${BRAND.url}${callPath(listing)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: listing.name,
    startDate: listing.startDate,
    endDate: listing.endDate,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    url: canonical,
    description: `${listing.name} is a Florida ${listing.category.toLowerCase()} accepting vendor applications.`,
    location: {
      "@type": "Place",
      name: listing.city,
      address: {
        "@type": "PostalAddress",
        addressLocality: listing.city,
        addressRegion: "FL",
        addressCountry: "US",
      },
    },
    offers: {
      "@type": "Offer",
      url: listing.applyUrl,
      price: listing.boothFeeAmount ?? undefined,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <main className="shell section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="kicker">{listing.category} · {listing.region}</div>
      <h1>{listing.name}</h1>
      <p className="lede">
        {listing.name} in {listing.city}, Florida is currently listed as accepting vendor applications.
        Confirm fees, deadlines, and booth rules on the official application before you apply.
      </p>
      <div className="panel" style={{ padding: 18, marginTop: 18 }}>
        <p><strong>City:</strong> <Link href={cityPath(listing.city)}>{listing.city}</Link></p>
        <p><strong>Region:</strong> <Link href={regionPath(listing.region)}>{listing.region}</Link></p>
        <p><strong>Event dates:</strong> {formatDateRange(listing.startDate, listing.endDate)}</p>
        <p><strong>Application deadline:</strong> {listing.applicationDeadline || "Open"} · {deadlineBadge(listing.applicationDeadline)}</p>
        <p><strong>Booth fee:</strong> {listing.boothFee}</p>
        <p><strong>Source:</strong> {listing.sourceName}</p>
        <div className="hero-actions" style={{ marginTop: 16 }}>
          <a className="button" href={listing.applyUrl} target="_blank" rel="noopener noreferrer">
            Apply on {listing.sourceName}
          </a>
          <Link className="ghost" href="/">Back to the board</Link>
        </div>
      </div>
    </main>
  );
}
