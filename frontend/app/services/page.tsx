import type { Metadata } from "next";
import { ServicesPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Our Services",
  description: "Explore Malens laboratory tests, imaging, screening and healthcare services in Lagos.",
};

export default function Page() {
  return <ServicesPage />;
}
