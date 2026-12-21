import type { Metadata } from "next";
import { SignupForm } from "@/components/SignupForm";
import { BRAND } from "@/lib/brand";
import { REGIONS, VENDOR_TYPES } from "@/lib/types";

export const metadata: Metadata = {
  title: "Weekly digest",
  description: `Join the free ${BRAND.name} newsletter for newly posted and soon-to-close Florida vendor applications.`,
  alternates: { canonical: "/newsletter" },
  openGraph: {
    title: `Weekly digest · ${BRAND.name}`,
    description: `Join the free ${BRAND.name} newsletter for newly posted and soon-to-close Florida vendor applications.`,
    url: "/newsletter",
    siteName: BRAND.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `Weekly digest · ${BRAND.name}`,
    description: `Join the free ${BRAND.name} newsletter for newly posted and soon-to-close Florida vendor applications.`,
  },
};

export default function NewsletterPage() {
  return (
    <main className="shell section">
      <div className="kicker">Free weekly vendor digest</div>
      <h1>The Florida calls worth packing the tent for.</h1>
      <p className="lede">
        {BRAND.name} sends one email a week with newly posted and soon-to-close vendor applications.
        Choose a region if you only work one coast. Questions go to{" "}
        <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
      </p>
      <div style={{ maxWidth: 640, marginTop: 24 }}>
        <SignupForm
          action="/api/newsletter"
          submitLabel="Join the free digest"
          fields={[
            { name: "email", label: "Email", type: "email", required: true },
            { name: "region", label: "Florida region", options: [...REGIONS], placeholder: "Any region" },
            { name: "vendorType", label: "Vendor type", options: [...VENDOR_TYPES], placeholder: "Optional" },
          ]}
        />
      </div>
    </main>
  );
}
