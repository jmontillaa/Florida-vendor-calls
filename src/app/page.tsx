import type { Metadata } from "next";
import Link from "next/link";
import { Directory } from "@/components/Directory";
import { BRAND } from "@/lib/brand";
import { loadBoard } from "@/lib/board";
import { floridaToday } from "@/lib/listing-format";
import { startSchedulers } from "@/lib/scheduler";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: BRAND.name,
    description: BRAND.description,
    url: "/",
    siteName: BRAND.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: BRAND.name,
    description: BRAND.description,
  },
};

export default async function HomePage() {
  startSchedulers();
  const board = await loadBoard();
  const today = floridaToday();
  const listings = board.listings;

  return (
    <main className="shell">
      <section className="hero">
        <div className="kicker">{BRAND.name} · Florida makers · markets · festivals</div>
        <h1>Open vendor calls, closing soon first.</h1>
        <p className="lede">
          {BRAND.name} is a weekly board of real Florida craft fairs, art festivals, markets, and food events that are still taking applications.
          {` ${listings.length} verified calls`} are on the board. Last updated{" "}
          {new Date(board.lastUpdated).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            timeZone: "America/New_York",
          })}
          .
        </p>
        <div className="hero-actions">
          <Link className="button" href="/newsletter">Get the free weekly digest</Link>
          <Link className="ghost" href="/organizers">Post or feature an event</Link>
          <Link className="ghost" href="/cities">Browse by city</Link>
        </div>
      </section>
      <Directory listings={listings} today={today} />
    </main>
  );
}
