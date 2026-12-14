import type { Metadata } from "next";
import { HealthTipsPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Health Tips & Test Guide",
  description: "Simple health tips and plain-language explanations of laboratory tests, scans and diagnostic services.",
};

export default function Page() {
  return <HealthTipsPage />;
}
