"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  ["Home", "/"],
  ["About", "/about"],
  ["Packages", "/packages"],
  ["Locations", "/locations"],
  ["Health tips", "/health-tips"],
  ["FAQs", "/faqs"],
  ["Appointments", "/appointment"],
  ["Contact", "/contact"],
] as const;

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container nav">
        <Link className="brand" href="/" onClick={() => setMenuOpen(false)}>
          <img src="/images/logo.png" alt="Malens logo" />
          <span className="brand-name">
            MALENS DIAGNOSTIC
            <small>AND HEALTHCARE SERVICES LIMITED</small>
          </span>
        </Link>
        <button
          className="menu-btn"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          &#9776;
        </button>
        <ul className={`nav-links${menuOpen ? " open" : ""}`}>
          {links.map(([name, href]) => (
            <li key={href}>
              <Link
                className={pathname === href ? "active" : ""}
                href={href}
                onClick={() => setMenuOpen(false)}
              >
                {name}
              </Link>
            </li>
          ))}
          <li>
            <Link
              className="btn btn-red"
              href="/services"
              style={{ color: "#fff" }}
              onClick={() => setMenuOpen(false)}
            >
              Our services
            </Link>
          </li>
        </ul>
      </div>
    </header>
  );
}
