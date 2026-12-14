import Link from "next/link";

const links = [
  ["Home", "/"],
  ["About", "/about"],
  ["Packages", "/packages"],
  ["Locations", "/locations"],
  ["Health tips", "/health-tips"],
  ["Appointments", "/appointment"],
  ["Contact", "/contact"],
] as const;

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <p>Expertise, Service and Accuracy</p>
            <p>Accurate results. Caring hands.</p>
          </div>
          <div>
            <h3>Pages</h3>
            <ul>
              {links.map(([name, href]) => (
                <li key={href}>
                  <Link href={href}>{name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Contact</h3>
            <ul>
              <li><a href="tel:+2348150802089">0815 080 2089</a></li>
              <li><a href="tel:+2349167673101">0916 767 3101</a></li>
              <li><a href="mailto:malensdiagnosticsolutions16@gmail.com">malensdiagnosticsolutions16@gmail.com</a></li>
              <li><Link href="/locations">Ikorodu &amp; Lekki, Lagos</Link></li>
            </ul>
          </div>
        </div>
        <div className="copy">
          &copy; {new Date().getFullYear()} Malens Diagnostic and Healthcare
          Services Limited. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
