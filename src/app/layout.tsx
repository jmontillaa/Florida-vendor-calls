import type { Metadata } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import Link from "next/link";
import { headers } from "next/headers";
import { BRAND } from "@/lib/brand";
import { rememberPrivateOwner, viewerIsOwner } from "@/lib/owner";
import { startSchedulers } from "@/lib/scheduler";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito" });

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: {
    default: BRAND.name,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BRAND.url,
    siteName: BRAND.name,
    title: BRAND.name,
    description: BRAND.description,
  },
  twitter: {
    card: "summary",
    title: BRAND.name,
    description: BRAND.description,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  startSchedulers();
  const headerList = await headers();
  await rememberPrivateOwner(headerList).catch(() => undefined);
  const showAdmin = await viewerIsOwner(headerList).catch(() => false);

  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${nunito.variable}`}>
        <header className="site-header">
          <div className="shell header-row">
            <Link href="/" className="brand">
              <strong>{BRAND.name}</strong>
              <span>Open calls for makers, artists, growers, and food trucks</span>
            </Link>
            <nav className="nav">
              <Link href="/">Directory</Link>
              <Link href="/newsletter">Weekly digest</Link>
              <Link href="/organizers">Post an event</Link>
              <Link href="/pro">Pro alerts</Link>
              {showAdmin ? <Link href="/admin">Preview stats</Link> : null}
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="shell footer-stack">
            <div>
              {BRAND.name} · <a href={BRAND.url}>floridavendorcalls.com</a> ·{" "}
              <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
            </div>
            <div>
              Listings are pulled from public FestApply and Eventeny pages. Always confirm fees and deadlines on the official application.
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
