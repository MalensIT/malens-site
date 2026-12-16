"use client";

import { useState } from "react";
import branchData from "../public/data/branches.json";

type Branch = {
  name: string;
  area: "Ikorodu" | "Lekki";
  address: string;
  phone: string;
  hours: string;
  description: string;
};

const branches = branchData as Branch[];

export default function BranchList() {
  const [area, setArea] = useState("All");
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
      <div className="branches">
        {visibleBranches.map((branch) => (
          <article className="branch" key={branch.name}>
            <span className="tag area">{branch.area}</span><h3>{branch.name}</h3>
            <p className="addr">{branch.address}</p>
            <p className="meta">{branch.description}</p>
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
    </>
  );
}
