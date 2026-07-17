import type { Metadata } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://danielhgrogan-rgb.github.io/mediterranean-home-planner";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Harborline — Mediterranean Home Plan",
  description:
    "A visual savings, financing and market dashboard for a future home in coastal Spain or southern France.",
  openGraph: {
    title: "Harborline — Mediterranean Home Plan",
    description: "Your Mediterranean home, in sight.",
    type: "website",
    url: siteUrl,
    images: [
      {
        url: `${siteUrl}/og.png`,
        width: 1536,
        height: 905,
        alt: "Harborline — Your Mediterranean home, in sight.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Harborline — Mediterranean Home Plan",
    description: "Your Mediterranean home, in sight.",
    images: [`${siteUrl}/og.png`],
  },
  alternates: { canonical: siteUrl },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
