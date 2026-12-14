import type { Metadata } from "next";
import { AboutPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about Malens Diagnostic and Healthcare Services: our vision, mission and core values.",
};

export default function Page() {
  return <AboutPage />;
}
