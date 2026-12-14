import Link from "next/link";
import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  children,
  image,
  alt,
}: {
  eyebrow: string;
  title: ReactNode;
  children: ReactNode;
  image: string;
  alt: string;
}) {
  return (
    <section className="page-head">
      <div className="container page-hero-grid">
        <div className="page-hero-copy">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <div className="lead">{children}</div>
        </div>
        <div className="page-hero-visual">
          <img src={image} alt={alt} />
        </div>
      </div>
    </section>
  );
}

export function CallToAction({
  title,
  children,
  href = "/contact",
  label = "Contact us",
}: {
  title: string;
  children: ReactNode;
  href?: string;
  label?: string;
}) {
  return (
    <section className="cta-section">
      <div className="container">
        <div className="cta">
          <h2>{title}</h2>
          <p>{children}</p>
          <Link className="btn btn-red" href={href}>{label}</Link>
        </div>
      </div>
    </section>
  );
}
