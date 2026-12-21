import type { Metadata } from "next";
import { OrganizerForm } from "@/components/OrganizerForm";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Post an event",
  description: `Submit a Florida vendor call to ${BRAND.name}, or reserve a featured listing.`,
  alternates: { canonical: "/organizers" },
  openGraph: {
    title: `Post an event · ${BRAND.name}`,
    description: `Submit a Florida vendor call to ${BRAND.name}, or reserve a featured listing.`,
    url: "/organizers",
    siteName: BRAND.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `Post an event · ${BRAND.name}`,
    description: `Submit a Florida vendor call to ${BRAND.name}, or reserve a featured listing.`,
  },
};

export default function OrganizersPage() {
  return (
    <main className="shell section">
      <div className="kicker">For event organizers</div>
      <h1>Post a Florida vendor call, or reserve a featured slot.</h1>
      <p className="lede">
        Free submissions are reviewed before they appear on {BRAND.name}. Featured listings are $49 and the weekly newsletter sponsor slot is $50.
        Checkout stays in preview mode until Stripe is connected. Contact{" "}
        <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
      </p>
      <div style={{ maxWidth: 760, marginTop: 24 }}>
        <OrganizerForm />
      </div>
    </main>
  );
}
