"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Enquiry = {
  id: number;
  name: string;
  email: string;
  phone: string;
  area: string;
  service: string;
  message: string;
  created_at: string;
  submission_type: "enquiry" | "appointment";
  public_reference: string | null;
};

const pageSize = 50;

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
}

function detailOr(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string") {
    return payload.detail;
  }
  return fallback;
}

function isEnquiryPage(value: unknown): value is { items: Enquiry[]; total: number } {
  return value !== null && typeof value === "object" && "items" in value && Array.isArray(value.items)
    && "total" in value && typeof value.total === "number";
}

function addDetail(label: string, value: string | null | undefined) {
  return <div key={label}><dt>{label}</dt><dd>{value || "Not provided"}</dd></div>;
}

export default function AdminInbox() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loginStatus, setLoginStatus] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [inboxStatus, setInboxStatus] = useState("");
  const [alertCount, setAlertCount] = useState(0);
  const [alertStatus, setAlertStatus] = useState("");
  const loadEnquiries = useCallback(async (nextOffset: number, nextQuery: string) => {
    setInboxStatus("Loading enquiries...");
    const parameters = new URLSearchParams({
      limit: String(pageSize),
      offset: String(nextOffset),
      q: nextQuery,
    });
    const response = await fetch(`/api/admin/enquiries?${parameters}`);
    if (response.status === 401) {
      setAuthenticated(false);
      setLoginStatus("Please sign in to view enquiries.");
      return;
    }
    const result = await readJson(response);
    if (!response.ok) throw new Error(detailOr(result, "Could not load enquiries."));
    if (!isEnquiryPage(result)) throw new Error("The server returned an invalid enquiry list.");
    setItems(result.items);
    setTotal(result.total);
    setOffset(nextOffset);
    setInboxStatus(result.total === 0
      ? (nextQuery ? "No requests match your search." : "No saved enquiries or appointment requests yet.")
      : "");
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/appointment-alerts");
      if (response.status === 401) {
        setAuthenticated(false);
        setLoginStatus("Please sign in to view appointment alerts.");
        return;
      }
      const result: unknown = await readJson(response);
      if (!response.ok) throw new Error(detailOr(result, "Could not check appointment requests."));
      if (!result || typeof result !== "object" || !("count" in result) || typeof result.count !== "number" || !Number.isInteger(result.count) || result.count < 0) {
        throw new Error("The server returned an invalid appointment alert count.");
      }
      setAlertCount(result.count);
      setAlertStatus("");
    } catch (reason) {
      setAlertStatus(reason instanceof Error ? reason.message : "Could not check appointment requests.");
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/session")
      .then(async (response) => {
        const result: unknown = await readJson(response);
        if (!response.ok) throw new Error(detailOr(result, "Could not check admin session."));
        const signedIn = result !== null && typeof result === "object" && "authenticated" in result && result.authenticated === true;
        if (signedIn) {
          setAuthenticated(true);
          await loadEnquiries(0, "");
          await refreshAlerts();
        }
      })
      .catch((reason: unknown) => setLoginStatus(reason instanceof Error ? reason.message : "Could not check admin session."))
      .finally(() => setChecking(false));
  }, [loadEnquiries, refreshAlerts]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLoginStatus("Signing in...");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result: unknown = await readJson(response);
      if (!response.ok) throw new Error(detailOr(result, "Sign-in failed."));
      setPassword("");
      setAuthenticated(true);
      await loadEnquiries(0, "");
      await refreshAlerts();
    } catch (reason) {
      setAuthenticated(false);
      setLoginStatus(reason instanceof Error ? reason.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(search.trim());
    try {
      await loadEnquiries(0, search.trim());
    } catch (reason) {
      setInboxStatus(reason instanceof Error ? reason.message : "Could not load enquiries.");
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      const result: unknown = await readJson(response);
      if (!response.ok) throw new Error(detailOr(result, "Could not sign out."));
      setAuthenticated(false);
      setItems([]);
      setLoginStatus("");
    } catch (reason) {
      setInboxStatus(reason instanceof Error ? reason.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  }

  async function markAppointmentsSeen() {
    setAlertStatus("Updating appointment requests...");
    try {
      const response = await fetch("/api/admin/appointment-alerts/seen", { method: "POST" });
      const result: unknown = await readJson(response);
      if (!response.ok) throw new Error(detailOr(result, "Could not update appointment requests."));
      await refreshAlerts();
    } catch (reason) {
      setAlertStatus(reason instanceof Error ? reason.message : "Could not update appointment requests.");
    }
  }

  async function changePage(nextOffset: number) {
    try {
      await loadEnquiries(nextOffset, query);
    } catch (reason) {
      setInboxStatus(reason instanceof Error ? reason.message : "Could not load enquiries.");
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.floor(offset / pageSize) + 1;

  return (
    <>
      <header className="admin-header">
        <Link className="brand" href="/">
          <img src="/images/logo.png" alt="" />
          <span>Malens <small>Private admin inbox</small></span>
        </Link>
        <Link className="back-link" href="/">Back to website</Link>
      </header>
      <main className="admin-main">
        {!authenticated ? (
          <section className="panel login-panel">
            <p className="eyebrow">Admin access</p>
            <h1>Enquiries &amp; appointment requests</h1>
            <p>Sign in to view enquiries and appointment requests submitted through the website.</p>
            <form onSubmit={handleLogin}>
              <label htmlFor="admin-password">Admin password</label>
              <input id="admin-password" name="password" type="password" autoComplete="current-password"
                required maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} />
              <button type="submit" disabled={busy || checking}>{busy ? "Signing in..." : "Sign in"}</button>
            </form>
            <p className="status" role="alert" aria-live="polite">{checking ? "Checking session..." : loginStatus}</p>
          </section>
        ) : (
          <section className="inbox">
            <div className="inbox-heading"><div><p className="eyebrow">Private admin inbox</p><h1>Enquiries &amp; appointment requests</h1></div>
              <button className="secondary-button" type="button" onClick={handleLogout} disabled={busy}>Sign out</button>
            </div>
            {alertCount > 0 && <div className="appointment-alert">
              <p><span className="appointment-alert-count">{alertCount}</span><span>{alertCount === 1 ? "new appointment request needs review" : "new appointment requests need review"}</span></p>
              <button className="secondary-button" type="button" onClick={markAppointmentsSeen}>Mark as reviewed</button>
            </div>}
            <p className="status" role="status">{alertStatus}</p>
            <form className="search-form" onSubmit={handleSearch}>
              <label className="visually-hidden" htmlFor="search-term">Search enquiries</label>
              <input id="search-term" type="search" maxLength={100} placeholder="Search name, email, service or message"
                value={search} onChange={(event) => setSearch(event.target.value)} />
              <button type="submit">Search</button>
            </form>
            <p className="status" role="status" aria-live="polite">{inboxStatus}</p>
            <div className="enquiry-list">
              {items.map((item) => {
                const submitted = new Date(item.created_at);
                return <article className="enquiry-card" key={item.id}>
                  <header><h2>{item.name}</h2>
                    {item.submission_type === "appointment" && <span className="request-kind-badge">Appointment request</span>}
                    <time dateTime={item.created_at}>{Number.isNaN(submitted.getTime()) ? item.created_at : submitted.toLocaleString()}</time>
                  </header>
                  <dl className="enquiry-details">
                    {addDetail("Email", item.email)}
                    {addDetail("Phone", item.phone)}
                    {addDetail("Preferred area", item.area)}
                    {addDetail("Test or package", item.service)}
                    {item.submission_type === "appointment" && item.public_reference && addDetail("Request reference", item.public_reference)}
                  </dl>
                  <p className="eyebrow">Message</p><p className="enquiry-message">{item.message}</p>
                </article>;
              })}
            </div>
            <nav className="pagination" aria-label="Enquiry pages">
              <button className="secondary-button" type="button" disabled={offset === 0}
                onClick={() => void changePage(Math.max(0, offset - pageSize))}>Previous</button>
              <span>Page {currentPage} of {pageCount} · {total} total</span>
              <button className="secondary-button" type="button" disabled={offset + items.length >= total}
                onClick={() => void changePage(offset + pageSize)}>Next</button>
            </nav>
          </section>
        )}
      </main>
    </>
  );
}
