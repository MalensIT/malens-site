import type { Metadata } from "next";
import { LocationsPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Our Locations",
  description: "Find a Malens centre in Ikorodu or Lekki, Lagos.",
};

export default function Page() {
  return <LocationsPage />;
}
