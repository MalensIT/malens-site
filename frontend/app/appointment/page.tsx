import type { Metadata } from "next";
import { AppointmentPage } from "@/components/PublicPages";

export const metadata: Metadata = {
  title: "Request an Appointment",
  description: "Request an appointment with Malens Diagnostic and Healthcare Services.",
};

export default function Page() {
  return <AppointmentPage />;
}
