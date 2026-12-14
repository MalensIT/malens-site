"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type PackageGroup = { title: string; items: string[] };
type HealthPackage = {
  id: string;
  category: string;
  audience: "male" | "female" | "all";
  name: string;
  price: number | null;
  groups: PackageGroup[];
};

function isHealthPackage(value: unknown): value is HealthPackage {
  return value !== null && typeof value === "object"
    && "id" in value && typeof value.id === "string"
    && "category" in value && typeof value.category === "string"
    && "audience" in value && (value.audience === "male" || value.audience === "female" || value.audience === "all")
    && "name" in value && typeof value.name === "string"
    && "price" in value && (typeof value.price === "number" || value.price === null)
    && "groups" in value && Array.isArray(value.groups)
    && value.groups.every((group: unknown) => group !== null && typeof group === "object"
      && "title" in group && typeof group.title === "string"
      && "items" in group && Array.isArray(group.items) && group.items.every((item: unknown) => typeof item === "string"));
}

const categories = [
  ["wellness", "Health screening"],
  ["sti", "STI & UTI screening"],
  ["cardiac", "Heart (cardiac) screening"],
  ["cancer", "Cancer screening"],
  ["diabetes", "Diabetes screening"],
] as const;

export default function PackageList() {
  const [packages, setPackages] = useState<HealthPackage[]>([]);
  const [category, setCategory] = useState<string>("wellness");
  const [audience, setAudience] = useState<"female" | "male">("female");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/data/packages.json")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load packages.");
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every(isHealthPackage)) throw new Error("Package information has an invalid format.");
        setPackages(data);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Packages are unavailable right now."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = packages.filter((item) =>
    item.category === category && (item.audience === "all" || item.audience === audience),
  );
  const showAudience = category !== "cardiac" && category !== "diabetes";
  const price = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

  return (
    <>
      <div className="filters" role="group" aria-label="Package type">
        {categories.map(([value, label]) => (
          <button className={`filter${category === value ? " on" : ""}`} type="button" key={value}
            aria-pressed={category === value} onClick={() => setCategory(value)}>{label}</button>
        ))}
      </div>
      {showAudience && <div className="filters" role="group" aria-label="Package for">
        {(["female", "male"] as const).map((value) => (
          <button className={`filter${audience === value ? " on" : ""}`} type="button" key={value}
            aria-pressed={audience === value} onClick={() => setAudience(value)}>
            {value[0].toUpperCase() + value.slice(1)}
          </button>
        ))}
      </div>}
      {loading ? <p role="status">Loading packages...</p> : error ? <p role="status">{error} Please contact us.</p> : (
        <div className="pk-grid">
          {filtered.map((item) => {
            const count = item.groups.reduce((sum, group) => sum + group.items.length, 0);
            const label = item.audience === "all" ? item.name : `${item.name} (${item.audience[0].toUpperCase()}${item.audience.slice(1)})`;
            return (
              <article className="pkg" key={item.id}>
                <h3>{item.name}</h3>
                <div className={`price${item.price == null ? " ask" : ""}`}>{item.price == null ? "Price on request" : price(item.price)}</div>
                <p className="count">{count} tests and checks</p>
                <details><summary>See what's included</summary>
                  {item.groups.map((group) => (
                    <div key={group.title}>
                      {item.groups.length > 1 && <h4>{group.title}</h4>}
                      <ul>{group.items.map((entry) => <li key={entry}>{entry}</li>)}</ul>
                    </div>
                  ))}
                </details>
                <Link className="btn btn-red" href={`/appointment?service=${encodeURIComponent(label)}`}>Request this package</Link>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
