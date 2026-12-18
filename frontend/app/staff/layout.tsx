import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Staff Portal | Malens",
  robots: { index: false, follow: false, noarchive: true },
};

export default function StaffLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
