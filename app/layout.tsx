import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_TITLE, siteUrl } from "@/lib/seo";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-montserrat",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_TITLE, template: "%s | AH Originals" },
  description: SITE_DESCRIPTION,
  applicationName: "AH Originals",
  // Browser tab and phone home-screen icon (public/icon.png, 512 × 512)
  icons: { icon: { url: "/icon.png", type: "image/png" }, apple: "/icon.png" },
  // Shared by every page. (No title/description here: share previews then use
  // each page's own title and description.)
  openGraph: { type: "website", siteName: "AH Originals", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${montserrat.variable} ${inter.variable}`}>
      {/* Shop pages add their frame in app/(shop)/layout.tsx; the admin panel in app/admin */}
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  );
}
