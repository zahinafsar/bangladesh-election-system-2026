import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://election-bd.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Bangladesh Election 2026 — Secure Digital Voting",
    template: "%s | Bangladesh Election 2026",
  },
  description:
    "Secure, face-verified digital voting platform for the Bangladesh National Election 2026. Cast your vote transparently and view live results.",
  keywords: [
    "Bangladesh election 2026",
    "বাংলাদেশ নির্বাচন ২০২৬",
    "digital voting Bangladesh",
    "online voting",
    "face verification voting",
    "election results Bangladesh",
    "BNP",
    "Jamaat",
    "NCP",
    "Jatiya Party",
  ],
  authors: [{ name: "Election BD" }],
  openGraph: {
    type: "website",
    locale: "en_BD",
    alternateLocale: "bn_BD",
    siteName: "Bangladesh Election 2026",
    title: "Bangladesh Election 2026 — Secure Digital Voting",
    description:
      "Cast your vote securely with face verification. View live election results for Bangladesh 2026.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Bangladesh Election 2026 — Secure Digital Voting",
    description:
      "Cast your vote securely with face verification. View live election results for Bangladesh 2026.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: siteUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Bangladesh Election 2026",
    description:
      "Secure digital voting platform for Bangladesh National Election 2026 with face verification",
    url: siteUrl,
    applicationCategory: "Government",
    operatingSystem: "Web",
    inLanguage: ["en", "bn"],
  };

  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <header className="border-b border-bd-green/10 bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <a href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-bd-green text-xl text-white">
                🗳️
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight text-bd-green">
                  Bangladesh Election 2026
                </h1>
                <p className="text-xs text-gray-500">
                  জাতীয় নির্বাচন ২০২৬
                </p>
              </div>
            </a>
            <nav className="flex gap-4 text-sm font-medium">
              <a
                href="/"
                className="text-gray-600 transition-colors hover:text-bd-green"
              >
                Vote
              </a>
              <a
                href="/results"
                className="text-gray-600 transition-colors hover:text-bd-green"
              >
                Results
              </a>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
