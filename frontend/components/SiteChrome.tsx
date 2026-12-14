"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Footer from "./Footer";
import Header from "./Header";

export default function SiteChrome({ children }: Readonly<{ children: ReactNode }>) {
  const isAdmin = usePathname() === "/admin";
  if (isAdmin) return children;

  return (
    <>
      <Header />
      {children}
      <Footer />
      <Script src="/js/assistant.js" strategy="afterInteractive" />
    </>
  );
}
