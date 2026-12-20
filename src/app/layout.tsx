import type { Metadata, Viewport } from "next";
import { Inter_Tight, Inter, JetBrains_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import es from "@/i18n/es";
import "./globals.css";

// display: a tightly tracked grotesque (variable, so 400–600 come from one file)
const display = Inter_Tight({ subsets: ["latin"], variable: "--font-display-face", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600"], variable: "--font-arabic", display: "swap", preload: false });

/**
 * Runs before first paint: marks JS, and applies the stored Lights / Sound & motion choice
 * (or the reduced-motion default) so the page never flashes the wrong theme.
 */
const BOOT = `(function(){var d=document.documentElement;d.classList.add('js');var l='on',m=matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on';try{var p=JSON.parse(localStorage.getItem('regata:prefs')||'{}');if(p.lights==='off')l='off';if(p.motion==='on'||p.motion==='off')m=p.motion}catch(e){}d.dataset.lights=l;d.dataset.motion=m;d.style.colorScheme=l==='on'?'light':'dark'})()`;

export const metadata: Metadata = {
  title: es.meta.title,
  description: es.meta.description,
  // set at build time (the Pages workflow passes its URL); replace when a custom domain exists
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://example.com"),
  alternates: { languages: { es: "/", ca: "/?lang=ca", en: "/?lang=en" } },
  openGraph: { title: es.meta.title, description: es.meta.description, type: "website", locale: "es_ES" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#070707",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" dir="ltr" className={`${display.variable} ${inter.variable} ${mono.variable} ${arabic.variable}`} suppressHydrationWarning>
      <head>
        {/* enables reveal animations only when JS runs; content stays visible without it */}
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body className="bg-bg font-sans text-fg antialiased">
        {children}
      </body>
    </html>
  );
}
