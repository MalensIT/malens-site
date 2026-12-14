import type { Metadata } from "next";
import { PackagesPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Health Screening Packages",
  description: "Explore health screening packages from Malens Diagnostic and Healthcare Services.",
};

export default function Page() {
  return <PackagesPage />;
}
