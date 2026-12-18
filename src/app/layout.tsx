import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import es from "@/i18n/es";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600"], variable: "--font-arabic", display: "swap", preload: false });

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
  themeColor: "#0a1926",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" dir="ltr" className={`${fraunces.variable} ${inter.variable} ${mono.variable} ${arabic.variable}`} suppressHydrationWarning>
      <body>
        {children}
      </body>
    </html>
  );
}
