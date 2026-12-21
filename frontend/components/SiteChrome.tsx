"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Footer from "./Footer";
import Header from "./Header";
import WelcomeRobot from "./WelcomeRobot";

export default function SiteChrome({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const isPrivatePortal = pathname === "/admin" || pathname.startsWith("/staff/") || pathname.startsWith("/hr/");
  if (isPrivatePortal) return children;

  return (
    <>
      <Header />
      <WelcomeRobot />
      {children}
      <Footer />
      <Script src="/js/assistant.js" strategy="afterInteractive" />
    </>
  );
}
