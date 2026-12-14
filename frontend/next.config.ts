import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/about.html", destination: "/about", permanent: true },
      { source: "/services.html", destination: "/services", permanent: true },
      { source: "/packages.html", destination: "/packages", permanent: true },
      { source: "/locations.html", destination: "/locations", permanent: true },
      { source: "/health-tips.html", destination: "/health-tips", permanent: true },
      { source: "/appointment.html", destination: "/appointment", permanent: true },
      { source: "/contact.html", destination: "/contact", permanent: true },
      { source: "/admin.html", destination: "/admin", permanent: true },
    ];
  },
};

export default nextConfig;
