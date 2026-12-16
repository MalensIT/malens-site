import type { Metadata } from "next";
import { ServicesPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Diagnostic Tests, Scans & Medical Services in Lagos",
  description:
    "Explore Malens diagnostic services, including laboratory testing, ultrasound, CT scans, digital X-rays, mammography, echocardiography and more.",
  alternates: { canonical: "/services" },
};

export default function Page() {
  return <ServicesPage />;
}
