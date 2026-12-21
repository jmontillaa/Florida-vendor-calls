"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, REGIONS, type Listing } from "@/lib/types";
import { deadlineBadge, floridaToday, formatDateRange, isLowFee, isOpenNow } from "@/lib/listing-format";
import { callPath, cityPath } from "@/lib/slugs";

type SortKey = "closing" | "event" | "newest";

export function Directory({ listings, today: initialToday }: { listings: Listing[]; today: string }) {
  const today = floridaToday() || initialToday;
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("All");
  const [category, setCategory] = useState("All");
  const [lowFee, setLowFee] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [sort, setSort] = useState<SortKey>("closing");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = listings.filter((listing) => {
      if (region !== "All" && listing.region !== region) return false;
      if (category !== "All" && listing.category !== category) return false;
      if (lowFee && !isLowFee(listing)) return false;
      if (openNow && !isOpenNow(listing, today)) return false;
      if (!needle) return true;
      return `${listing.name} ${listing.city} ${listing.region} ${listing.category}`.toLowerCase().includes(needle);
    });

    rows.sort((a, b) => {
      if (sort === "event") return a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name);
      if (sort === "newest") {
        const af = (a as Listing & { firstSeenAt?: string }).firstSeenAt ?? "";
        const bf = (b as Listing & { firstSeenAt?: string }).firstSeenAt ?? "";
        return bf.localeCompare(af) || a.startDate.localeCompare(b.startDate);
      }
      const ad = a.applicationDeadline ?? "9999-12-31";
      const bd = b.applicationDeadline ?? "9999-12-31";
      return ad.localeCompare(bd) || a.startDate.localeCompare(b.startDate);
    });
    return rows;
  }, [listings, query, region, category, lowFee, openNow, sort, today]);

  const featured = filtered.filter((listing) => listing.featured);

  return (
    <section>
      <div className="banner">
        <div>
          <span className="featured-label">Featured</span>
          <strong>Organizers can pin a call to the top of the board</strong>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            No paid featured listings are live yet. This slot is reserved for a $49 featured event, clearly labeled when one is booked.
          </p>
        </div>
        <a className="button" href="/organizers">Feature an event</a>
      </div>

      {featured.length > 0 && (
        <div className="grid">
          {featured.map((listing) => (
            <ListingCard key={`featured-${listing.id}`} listing={listing} today={today} featured />
          ))}
        </div>
      )}

      <div className="toolbar panel" style={{ padding: 16 }}>
        <div className="search-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by event, city, or keyword"
            aria-label="Search listings"
          />
          <div className="sort-row">
            <label htmlFor="sort">Sort</label>
            <select id="sort" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
              <option value="closing">Closing Soon</option>
              <option value="event">Event Date</option>
              <option value="newest">Newly Added</option>
            </select>
          </div>
        </div>
        <div className="filter-row">
          <button className={`chip ${region === "All" ? "active" : ""}`} onClick={() => setRegion("All")}>All regions</button>
          {REGIONS.map((item) => (
            <button key={item} className={`chip ${region === item ? "active" : ""}`} onClick={() => setRegion(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <button className={`chip ${category === "All" ? "active" : ""}`} onClick={() => setCategory("All")}>All categories</button>
          {CATEGORIES.map((item) => (
            <button key={item} className={`chip ${category === item ? "active" : ""}`} onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <button className={`chip ${lowFee ? "active" : ""}`} onClick={() => setLowFee((value) => !value)}>Free / Low Fee</button>
          <button className={`chip ${openNow ? "active" : ""}`} onClick={() => setOpenNow((value) => !value)}>Open Now</button>
          <span className="muted">
            {filtered.length} open calls
            {openNow ? " · every call on this board is still accepting applications" : ""}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel empty">No matching vendor calls. Try another city, region, or category.</div>
      ) : (
        <div className="grid">
          {filtered.map((listing) => (
            <ListingCard key={listing.id} listing={listing} today={today} />
          ))}
        </div>
      )}
    </section>
  );
}

function ListingCard({ listing, today, featured = false }: { listing: Listing; today: string; featured?: boolean }) {
  const badge = deadlineBadge(listing.applicationDeadline, today);
  const soon = listing.applicationDeadline ? badge.includes("today") || badge.includes("tomorrow") || /Closes in [1-7] days/.test(badge) : false;
  return (
    <article className="card">
      <div className="filter-row">
        {featured && <span className="featured-label">Featured</span>}
        <span className="tag">{listing.category}</span>
        <span className={`badge ${soon ? "soon" : ""}`}>{badge}</span>
      </div>
      <h2><a href={callPath(listing)}>{listing.name}</a></h2>
      <div className="meta">
        <span><a href={cityPath(listing.city)}>{listing.city}</a> · {listing.region}</span>
        <span>{formatDateRange(listing.startDate, listing.endDate)}</span>
        <span>Booth fee: {listing.boothFee}</span>
      </div>
      <div className="card-foot">
        <span className="muted">Source: {listing.sourceName}</span>
        <a href={callPath(listing)}>Call details</a>
        <a className="button" href={listing.applyUrl} target="_blank" rel="noopener noreferrer">
          Apply / View Call
        </a>
      </div>
    </article>
  );
}
