import type { Metadata } from "next";
import { AppointmentPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Book a Diagnostic Test Appointment",
  description:
    "Contact Malens Diagnostics to request an appointment for laboratory tests, medical scans and other available healthcare services in Lagos.",
  alternates: { canonical: "/appointment" },
};

export default function Page() {
  return <AppointmentPage />;
}
