import type { Metadata } from "next";
import { LocationsPage } from "@/components/PublicPages";
import { LocalLocationContent } from "@/components/LocalSearchContent";

export const metadata: Metadata = {
  title: "Our Diagnostic Centre Locations in Ikorodu & Lekki",
  description:
    "Find Malens Diagnostics branches in Ijede, Library, Ebute, Agric, Odogunyan and Lekki, Lagos. View branch addresses and plan your visit.",
  alternates: { canonical: "/locations" },
};

export default function Page() {
  return (
    <>
      <LocationsPage />
      <LocalLocationContent />
    </>
  );
}
