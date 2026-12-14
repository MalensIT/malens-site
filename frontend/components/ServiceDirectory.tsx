"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type ServiceCategory = { name: string; items: string[] };

function isCategory(value: unknown): value is ServiceCategory {
  return value !== null && typeof value === "object"
    && "name" in value && typeof value.name === "string"
    && "items" in value && Array.isArray(value.items)
    && value.items.every((item: unknown) => typeof item === "string");
}

export default function ServiceDirectory() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/data/services.json")
      .then(async (response) => {
        if (!response.ok) throw new Error(`Catalogue request failed (HTTP ${response.status}).`);
        const data: unknown = await response.json();
        if (!data || typeof data !== "object" || !("categories" in data) || !Array.isArray(data.categories) || !data.categories.every(isCategory)) {
          throw new Error("The service catalogue has an invalid format.");
        }
        setCategories(data.categories);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "The service list could not be loaded."));
  }, []);

  if (error) {
    return <p className="service-directory-error" role="status">The full service list could not be loaded. Please <Link href="/contact">contact our team</Link> for assistance.</p>;
  }
  if (categories.length === 0) return <div className="service-directory" aria-busy="true"><p>Loading the service catalogue...</p></div>;

  return (
    <div className="service-directory" aria-busy="false">
      {categories.map((category) => (
        <details className="service-category" key={category.name}>
          <summary><span>{category.name}</span><span className="service-category-count">{category.items.length} listed</span></summary>
          <ul className="service-name-list">{category.items.filter((item) => typeof item === "string").map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
        </details>
      ))}
    </div>
  );
}
