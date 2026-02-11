import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cast Your Vote",
  description:
    "Verify your identity with face detection and cast your vote securely in the Bangladesh National Election 2026.",
  alternates: {
    canonical: "/vote",
  },
  openGraph: {
    title: "Cast Your Vote — Bangladesh Election 2026",
    description:
      "Secure face-verified voting for the Bangladesh National Election 2026.",
  },
};

export default function VoteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
