import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteChrome from "@/components/SiteChrome";
import "./globals.css";

const siteUrl = "https://malens-site.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Diagnostic Centre in Ikorodu & Lekki, Lagos | Malens Diagnostics",
    template: "%s | Malens Diagnostics",
  },
  description:
    "Malens Diagnostic and Healthcare Services provides laboratory testing, medical imaging and healthcare services across Ikorodu and Lekki, Lagos.",
  applicationName: "Malens Diagnostics",
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: siteUrl,
    siteName: "Malens Diagnostic and Healthcare Services Limited",
    title: "Malens Diagnostics | Diagnostic Centre in Ikorodu & Lekki, Lagos",
    description:
      "Laboratory testing, medical imaging and healthcare services at Malens centres in Ikorodu and Lekki, Lagos.",
    images: [{ url: "/images/logo.png", alt: "Malens Diagnostics" }],
  },
  twitter: {
    card: "summary",
    title: "Malens Diagnostics | Diagnostic Centre in Lagos",
    description:
      "Laboratory testing, medical imaging and healthcare services in Ikorodu and Lekki, Lagos.",
    images: ["/images/logo.png"],
  },
  icons: { icon: "/images/logo.png" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en-NG">
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
