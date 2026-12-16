import type { Metadata } from "next";
import { AboutPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "About Malens Diagnostic & Healthcare Services",
  description:
    "Learn about Malens Diagnostic and Healthcare Services Limited, our commitment to accurate diagnostics, patient care, vision, mission and values.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return <AboutPage />;
}
