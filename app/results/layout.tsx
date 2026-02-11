import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live Election Results",
  description:
    "View live vote tallies and results for the Bangladesh National Election 2026. Updated in real-time.",
  alternates: {
    canonical: "/results",
  },
  openGraph: {
    title: "Live Election Results — Bangladesh 2026",
    description:
      "Real-time vote counts and rankings for all parties in the Bangladesh National Election 2026.",
  },
};

export default function ResultsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
