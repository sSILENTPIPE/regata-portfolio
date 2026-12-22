import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import { profile } from "@/data/profile";
import es from "@/i18n/es";
import { SITE } from "@/lib/links";
import "./globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: "400", variable: "--plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--plex-mono", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: "400", variable: "--plex-arabic", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: profile.name,
  description: es.desc,
  openGraph: {
    title: profile.name,
    description: es.desc,
    type: "website",
    locale: "es_ES",
    images: [{ url: "/preview.jpg", width: 1200, height: 630, alt: `${profile.name}. ${es.alt}` }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, date: false, address: false, email: false }, // a phone makes no links of its own out of numbers
};

export const viewport: Viewport = { themeColor: "#040506", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Boot, on the pages that speak five languages, sets lang, dir and a class before React starts
  return (
    <html lang="es" dir="ltr" className={`${plex.variable} ${mono.variable} ${arabic.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
