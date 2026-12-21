import type { Metadata } from "next";
import { SignupForm } from "@/components/SignupForm";
import { BRAND } from "@/lib/brand";
import { CATEGORIES } from "@/lib/types";

export const metadata: Metadata = {
  title: "Pro alerts",
  description: `Join the ${BRAND.name} Vendor Pro waitlist for city and category alerts.`,
  alternates: { canonical: "/pro" },
  openGraph: {
    title: `Pro alerts · ${BRAND.name}`,
    description: `Join the ${BRAND.name} Vendor Pro waitlist for city and category alerts.`,
    url: "/pro",
    siteName: BRAND.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `Pro alerts · ${BRAND.name}`,
    description: `Join the ${BRAND.name} Vendor Pro waitlist for city and category alerts.`,
  },
};

export default function ProPage() {
  return (
    <main className="shell section">
      <div className="kicker">Vendor Pro Alerts · $5/mo waitlist</div>
      <h1>Instant alerts when a matching call opens.</h1>
      <p className="lede">
        Join the {BRAND.name} waitlist for city and category alerts plus deadline reminders. Billing starts when Pro launches; this preview only saves your place.
        Questions go to <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
      </p>
      <div style={{ maxWidth: 640, marginTop: 24 }}>
        <SignupForm
          action="/api/pro"
          submitLabel="Join the Pro waitlist"
          fields={[
            { name: "email", label: "Email", type: "email", required: true },
            { name: "city", label: "City", placeholder: "Optional, e.g. Sarasota" },
            { name: "category", label: "Category", options: [...CATEGORIES], placeholder: "Any category" },
          ]}
        />
      </div>
    </main>
  );
}
