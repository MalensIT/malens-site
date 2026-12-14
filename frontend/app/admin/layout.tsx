import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../admin.css";

export const metadata: Metadata = {
  title: "Admin Inbox",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
