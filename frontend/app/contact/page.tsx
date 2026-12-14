import type { Metadata } from "next";
import { ContactPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact Malens Diagnostic and Healthcare Services about tests, screening packages and locations.",
};

export default function Page() {
  return <ContactPage />;
}
