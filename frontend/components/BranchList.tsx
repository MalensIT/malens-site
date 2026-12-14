"use client";

import { useEffect, useState } from "react";

type Branch = {
  name: string;
  area: "Ikorodu" | "Lekki";
  address: string;
  phone: string;
  hours: string;
};

function isBranch(value: unknown): value is Branch {
  return value !== null && typeof value === "object"
    && "name" in value && typeof value.name === "string"
    && "area" in value && (value.area === "Ikorodu" || value.area === "Lekki")
    && "address" in value && typeof value.address === "string"
    && "phone" in value && typeof value.phone === "string"
    && "hours" in value && typeof value.hours === "string";
}

export default function BranchList() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [area, setArea] = useState("All");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/data/branches.json")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load branch information.");
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every(isBranch)) throw new Error("Branch information has an invalid format.");
        setBranches(data);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Locations are unavailable right now."))
      .finally(() => setLoading(false));
  }, []);

  const phoneLink = (phone: string) => `+234${phone.replace(/\D/g, "").replace(/^0/, "")}`;
  const visibleBranches = branches.filter((branch) => area === "All" || branch.area === area);

  return (
    <>
      <div className="filters" role="group" aria-label="Filter branches by area">
        {["All", "Ikorodu", "Lekki"].map((filter) => (
          <button className={`filter${area === filter ? " on" : ""}`} type="button" key={filter}
            aria-pressed={area === filter} onClick={() => setArea(filter)}>{filter}</button>
        ))}
      </div>
      {loading ? <p role="status">Loading locations...</p> : error ? <p role="status">{error} Please call us.</p> : (
        <div className="branches">
          {visibleBranches.map((branch) => (
            <article className="branch" key={branch.name}>
              <span className="tag area">{branch.area}</span><h3>{branch.name}</h3>
              <p className="addr">{branch.address}</p>
              {branch.hours && <p className="meta">Hours: {branch.hours}</p>}
              {branch.phone && <p className="meta">Call: <a href={`tel:${phoneLink(branch.phone)}`}>{branch.phone}</a></p>}
              <div className="actions">
                <a className="btn btn-navy" target="_blank" rel="noopener noreferrer"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}>Get directions</a>
                {branch.phone && <a className="btn btn-ghost" href={`tel:${phoneLink(branch.phone)}`}>Call</a>}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
