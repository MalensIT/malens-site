"use client";

import { FormEvent, useEffect, useState } from "react";

export default function StaffActivation() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [validating, setValidating] = useState(true);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") || "";
    setToken(value);
    if (!value) {
      setValidating(false);
      return;
    }
    fetch(`/api/staff/activate/validate?token=${encodeURIComponent(value)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        setValid(Boolean(result.valid));
        setEmail(result.email || "");
        setFullName(result.full_name || "");
      })
      .catch(() => setValid(false))
      .finally(() => setValidating(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/staff/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Account activation failed.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="activate-shell">
      <section className="activate-card">
        <a href="/" className="activate-brand"><span>M</span><strong>MALENS</strong></a>
        {validating ? <p>Checking your invitation…</p> : done ? (
          <>
            <div className="activate-success">✓</div>
            <h1>Your account is ready.</h1>
            <p>You can now sign in to the Malens Staff Portal with {email}.</p>
            <a className="activate-button" href="/staff/login">Go to staff sign in</a>
          </>
        ) : !valid ? (
          <>
            <h1>Invitation unavailable</h1>
            <p>This invitation link is invalid, expired, or has already been used. Please contact HR for a new invitation.</p>
            <a className="activate-button" href="/staff/login">Back to staff sign in</a>
          </>
        ) : (
          <>
            <p className="activate-kicker">STAFF ACCOUNT SETUP</p>
            <h1>Welcome{fullName ? `, ${fullName.split(" ")[0]}` : ""}.</h1>
            <p className="activate-copy">Create a password to activate your Malens Staff Portal account.</p>
            <div className="activate-email">{email}</div>
            <form onSubmit={submit}>
              <label htmlFor="new-password">Create password</label>
              <input id="new-password" type="password" minLength={12} autoComplete="new-password"
                value={password} onChange={(event) => setPassword(event.target.value)} required />
              <small>Use at least 12 characters.</small>
              <label htmlFor="confirm-password">Confirm password</label>
              <input id="confirm-password" type="password" minLength={12} autoComplete="new-password"
                value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
              {error && <p className="activate-error" role="alert">{error}</p>}
              <button className="activate-button" type="submit" disabled={saving}>
                {saving ? "Activating…" : "Activate account"}
              </button>
            </form>
          </>
        )}
      </section>
      <style jsx>{`
        .activate-shell{min-height:100vh;display:grid;place-items:center;padding:28px;background:#f4f6fa;color:#18304d}
        .activate-card{width:min(100%,470px);padding:42px;background:white;border:1px solid #e4eaf1;border-radius:16px;box-shadow:0 20px 55px #173b6510}
        .activate-brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#173b65;letter-spacing:2px;margin-bottom:42px}
        .activate-brand span{display:grid;place-items:center;width:36px;height:36px;background:#173b65;color:#fff;border-radius:9px;font-size:20px;font-weight:800}
        .activate-kicker{font-size:10px;letter-spacing:2px;font-weight:800;color:#c13e4b}
        h1{font-size:30px;letter-spacing:-.8px;margin:8px 0 12px}
        p{font-size:13px;line-height:1.7;color:#66768b}
        .activate-copy{margin-bottom:20px}
        .activate-email{background:#f5f7fa;border-radius:7px;padding:12px 14px;font-size:12px;color:#50627a;margin:18px 0 22px}
        form{display:grid;gap:9px}
        label{font-size:12px;font-weight:700;margin-top:9px}
        input{height:46px;border:1px solid #d9e1eb;border-radius:7px;padding:0 12px;font:inherit;outline:none}
        input:focus{border-color:#315e8b;box-shadow:0 0 0 3px #315e8b18}
        small{font-size:10px;color:#8190a2}
        .activate-button{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;border:0;border-radius:7px;background:#173b65;color:white;text-decoration:none;font-size:12px;font-weight:700;cursor:pointer;margin-top:14px}
        .activate-button:disabled{opacity:.65;cursor:wait}
        .activate-error{color:#b42332;font-size:12px;margin:4px 0}
        .activate-success{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#e6f5ef;color:#18734f;font-size:22px;margin-bottom:20px}
        @media(max-width:520px){.activate-card{padding:30px 22px}}
      `}</style>
    </main>
  );
}
