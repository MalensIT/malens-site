import type { Metadata } from "next";
import { PackagesPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Health Screening Packages in Lagos",
  description:
    "Explore Malens health screening packages and find check-up options designed to support informed decisions about your health.",
  alternates: { canonical: "/packages" },
};

export default function Page() {
  return <PackagesPage />;
}
