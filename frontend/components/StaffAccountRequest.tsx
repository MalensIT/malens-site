"use client";

import { FormEvent, useState } from "react";

export default function StaffAccountRequest() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/staff/account-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Your request could not be submitted.");
      setMessage(result.message || "Your request has been sent to HR.");
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred. Please try again.");
    } finally { setLoading(false); }
  }

  return (
    <main className="request-shell">
      <section className="request-card">
        <a className="request-brand" href="/" aria-label="Malens Diagnostics home"><img src="/images/logo.png" alt="Malens logo" /><span><strong>MALENS</strong><small>DIAGNOSTIC & HEALTHCARE SERVICES</small></span></a>
        <p className="request-kicker">STAFF PORTAL ACCESS</p>
        <h1>Request an account</h1>
        <p className="request-copy">Enter your work email address. Malens HR will review your request and email you a secure account setup link if it is approved.</p>
        <form onSubmit={submit}>
          <label htmlFor="request-email">Work email address</label>
          <input id="request-email" type="email" autoComplete="email" placeholder="you@company.com"
            value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254}/>
          {error && <p className="request-error" role="alert">{error}</p>}
          {message && <p className="request-success" role="status">{message}</p>}
          <button type="submit" disabled={loading}>{loading ? "Submitting…" : "Send account request"}</button>
        </form>
        <p className="request-note">Already have an account? <a href="/staff/login">Return to staff sign in</a></p>
        <div className="request-security">Private Malens staff workspace · HR approval required</div>
      </section>
      <style jsx>{`
        .request-shell{min-height:100vh;display:grid;place-items:center;padding:24px;background:linear-gradient(135deg,#f4f6fa,#eaf0f7);color:#18304d}
        .request-card{width:min(100%,480px);padding:44px;background:#fff;border:1px solid #e1e8f0;border-radius:18px;box-shadow:0 24px 70px #173b6518}
        .request-brand{display:flex;align-items:center;gap:12px;color:#173b65;text-decoration:none;letter-spacing:1.5px;margin-bottom:42px}.request-brand img{width:54px;height:54px;object-fit:contain;border-radius:10px;background:#fff}.request-brand strong{display:block;font-size:15px}.request-brand small{display:block;margin-top:3px;font-size:8px;letter-spacing:1px;color:#748398}
        .request-brand span{display:block;width:auto;height:auto;border-radius:0;background:transparent;box-shadow:none;color:inherit;font-size:inherit;font-weight:inherit}
        .request-kicker{font-size:10px;letter-spacing:2px;font-weight:800;color:#bf3d4a}
        h1{font-size:32px;letter-spacing:-.8px;margin:8px 0 12px;color:#173b65}
        .request-copy{font-size:13px;line-height:1.75;color:#68798e;margin:0 0 28px}
        form{display:grid;gap:10px}
        label{font-size:12px;font-weight:700;color:#28425f}
        input{height:49px;width:100%;border:1px solid #d7e0eb;border-radius:8px;padding:0 14px;font:inherit;font-size:13px;outline:none}
        input:focus{border-color:#315e8b;box-shadow:0 0 0 3px #315e8b18}
        button{height:49px;border:0;border-radius:8px;background:#173b65;color:white;font-size:12px;font-weight:800;margin-top:12px;transition:background .2s ease,transform .2s ease;cursor:pointer}
        button:hover:not(:disabled){background:#0f2d50;transform:translateY(-1px)}button:disabled{opacity:.65;cursor:wait}
        .request-error,.request-success{font-size:12px;line-height:1.6;padding:11px 13px;border-radius:7px;margin:5px 0}
        .request-error{background:#fff0f1;color:#a52e3c}.request-success{background:#eaf7f1;color:#176b4b}
        .request-note{font-size:11px;color:#718096;margin-top:25px}
        .request-note a{color:#173b65;font-weight:800}
        .request-security{border-top:1px solid #e8edf2;padding-top:18px;margin-top:28px;color:#8290a2;font-size:10px}
        @media(max-width:520px){.request-card{padding:32px 24px}}
      `}</style>
    </main>
  );
}
