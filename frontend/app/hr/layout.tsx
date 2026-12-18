import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "HR Portal | Malens",
  robots: { index: false, follow: false, noarchive: true },
};

export default function HrLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
