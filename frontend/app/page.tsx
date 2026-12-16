import type { Metadata } from "next";
import { HomePage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Diagnostic Centre in Ikorodu & Lekki, Lagos",
  description:
    "Choose Malens Diagnostics for laboratory tests, ultrasound, CT scans, digital X-rays and other healthcare services in Ikorodu and Lekki, Lagos.",
  alternates: { canonical: "/" },
};

export default function Page() {
  return <HomePage />;
}
