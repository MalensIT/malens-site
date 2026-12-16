import type { Metadata } from "next";
import { HealthTipsPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Health Tips & Diagnostic Test Guides",
  description:
    "Read practical health tips and easy-to-understand guides to laboratory tests, medical scans and diagnostic procedures.",
  alternates: { canonical: "/health-tips" },
};

export default function Page() {
  return <HealthTipsPage />;
}
