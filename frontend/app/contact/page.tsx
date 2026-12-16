import type { Metadata } from "next";
import { ContactPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Contact Malens Diagnostics in Lagos",
  description:
    "Get in touch with Malens Diagnostic and Healthcare Services for enquiries about diagnostic tests, health screening packages and branch locations.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return <ContactPage />;
}
