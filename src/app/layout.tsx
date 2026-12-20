import type { Metadata, Viewport } from "next";
import { Newsreader, Inter, JetBrains_Mono, IBM_Plex_Sans_Arabic, Noto_Naskh_Arabic } from "next/font/google";
import es from "@/i18n/es";
import "./globals.css";

const serif = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", display: "swap", axes: ["opsz"], style: ["normal", "italic"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600"], variable: "--font-arabic", display: "swap", preload: false });
const arabicSerif = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "500"], variable: "--font-arabic-serif", display: "swap", preload: false });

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
  themeColor: "#f7f5f0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" dir="ltr" className={`${serif.variable} ${inter.variable} ${mono.variable} ${arabic.variable} ${arabicSerif.variable}`} suppressHydrationWarning>
      <head>
        {/* enables reveal animations only when JS runs; content stays visible without it */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="bg-bg font-sans text-fg antialiased">
        {children}
      </body>
    </html>
  );
}
