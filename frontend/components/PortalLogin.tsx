"use client";

import { FormEvent, useState } from "react";

type PortalRole = "staff" | "hr";

export default function PortalLogin({ role }: { role: PortalRole }) {
  const isHr = role === "hr";
  const [email, setEmail] = useState(isHr ? "malensmedia@gmail.com" : "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`/api/${role}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });
      const responseText = await response.text();
      let result: { detail?: string; status?: string } = {};
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        result = {};
      }
      if (!response.ok) {
        const message = result.detail || (response.status >= 500
          ? "The portal server encountered a problem. Please try again shortly."
          : "Unable to sign in. Please check your details and try again.");
        throw new Error(message);
      }
      window.location.assign(isHr ? "/hr/dashboard" : "/staff/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred.");
      setLoading(false);
    }
  }

  return (
    <main className="portal-shell">
      <section className="portal-login-card">
        <a className="portal-brand" href="/" aria-label="Malens Diagnostics home">
          <img className="portal-logo" src="/images/logo.png" alt="Malens Diagnostic and Healthcare Services" />
          <span><strong>MALENS</strong><small>DIAGNOSTIC & HEALTHCARE SERVICES</small></span>
        </a>
        <div className="portal-eyebrow">{isHr ? "ADMINISTRATOR ACCESS" : "TEAM MEMBER ACCESS"}</div>
        <h1>{isHr ? "HR Portal" : "Staff Portal"}</h1>
        <p className="portal-intro">
          {isHr
            ? "Sign in to manage staff, attendance, requests and reports."
            : "Sign in to view your attendance and communicate with Human Resources."}
        </p>
        <form onSubmit={submit} className="portal-form">
          <label htmlFor={`${role}-email`}>Email address</label>
          <input id={`${role}-email`} type="email" autoComplete="username" required
            value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor={`${role}-password`}>Password</label>
          <div className="portal-password-wrap">
            <input id={`${role}-password`} type={showPassword ? "text" : "password"} autoComplete="current-password" required
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button className="portal-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {error && <p className="portal-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button>
        </form>
        {!isHr && <div className="portal-request-box"><div className="portal-request-copy"><span className="portal-request-icon" aria-hidden="true">＋</span><span><strong>New to the staff portal?</strong><small>Request an account through HR approval.</small></span></div><a className="portal-request-action" href="/staff/request-account">Request access <span aria-hidden="true">→</span></a></div>}
        <p className="portal-help">
          {isHr ? "For account access assistance, contact the system administrator." : "Staff accounts are created by HR. Contact HR if you have not received an invitation."}
        </p>
        <div className="portal-security"><span aria-hidden="true">●</span> Private and secure staff workspace</div>
      </section>
      <aside className="portal-side-panel">
        <div className="portal-side-content">
          <span>THE MALENS TEAM</span>
          <h2>Better care begins with a connected team.</h2>
          <p>A dedicated workspace for attendance, communication and everyday staff operations.</p>
        </div>
      </aside>
      <style jsx>{`
        .portal-shell{min-height:100vh;display:grid;grid-template-columns:minmax(360px, .92fr) 1.08fr;background:#f5f6fb;color:#172b45}
        .portal-login-card{width:min(100%,490px);margin:auto;padding:58px 56px}
        .portal-brand{display:flex;align-items:center;gap:12px;color:#173b65;text-decoration:none;margin-bottom:56px}
        .portal-logo{display:block;width:62px;height:62px;object-fit:contain;flex:0 0 auto;background:#fff;border-radius:12px;padding:3px;box-shadow:0 5px 16px #102b4a12}
        .portal-brand strong{display:block;letter-spacing:2px;font-size:17px}
        .portal-brand small{display:block;font-size:8px;letter-spacing:1.15px;margin-top:3px;color:#64758a}
        .portal-brand > span{display:block;width:auto;height:auto;border-radius:0;background:transparent;box-shadow:none;color:inherit}
        .portal-eyebrow{font-size:10px;letter-spacing:2px;font-weight:800;color:#C92A32;margin-bottom:12px}
        h1{font-size:36px;letter-spacing:-1px;margin:0 0 12px;color:#173b65}
        .portal-intro{font-size:14px;line-height:1.7;color:#64758a;margin:0 0 32px}
        .portal-form{display:grid;gap:10px}
        .portal-form label{font-size:12px;font-weight:700;color:#173b65;margin-top:8px}
        .portal-form input{width:100%;height:48px;border:1px solid #d8e0eb;border-radius:10px;background:white;padding:0 14px;font:inherit;color:#172b45;outline:none}
        .portal-form input:focus{border-color:#173b65;box-shadow:0 0 0 3px #173b6518}
        .portal-password-wrap{position:relative}
        .portal-password-wrap input{padding-right:72px}
        .portal-form .portal-password-toggle{position:absolute;right:12px;top:50%;transform:translateY(-50%);height:auto;margin:0;padding:6px 4px;background:transparent;color:#173b65;font-size:12px;font-weight:700;border:0;cursor:pointer}
        .portal-form .portal-password-toggle:hover{text-decoration:underline}
        .portal-form button{height:49px;border:0;border-radius:8px;background:#173b65;color:white;font-weight:700;font-size:13px;margin-top:15px;cursor:pointer}
        .portal-form button:disabled{opacity:.65;cursor:wait}
        .portal-error{color:#b42332;font-size:12px;margin:5px 0}
        .portal-help{font-size:11px;line-height:1.6;color:#7b8798;margin-top:24px}\n        .portal-request-box{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:22px;padding:14px 15px;border:1px solid #e0e7f0;border-radius:12px;background:linear-gradient(135deg,#fff 0%,#f7f9fc 100%)}\n        .portal-request-copy{display:flex;align-items:center;gap:10px;min-width:0}.portal-request-icon{display:grid;place-items:center;width:32px;height:32px;flex:0 0 auto;border-radius:9px;background:#edf2f8;color:#173b65;font-size:21px;font-weight:400}.portal-request-copy strong{display:block;color:#173b65;font-size:11px;line-height:1.4}.portal-request-copy small{display:block;margin-top:3px;color:#77869a;font-size:10px;line-height:1.4}.portal-request-action{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;color:#bd303a;text-decoration:none;font-size:11px;font-weight:800;white-space:nowrap}.portal-request-action span{font-size:15px;transition:transform .2s ease}.portal-request-action:hover span{transform:translateX(3px)}.portal-request-action:hover{text-decoration:underline}
        .portal-security{border-top:1px solid #e0e6ee;padding-top:20px;margin-top:38px;color:#69798e;font-size:11px}
        .portal-security span{color:#25866b;font-size:9px;margin-right:7px}
        .portal-side-panel{position:relative;display:flex;align-items:flex-end;min-height:100vh;padding:72px;background:linear-gradient(135deg,#0b2340 0%,#173f69 60%,#1d4d76 100%);overflow:hidden}
        .portal-side-panel:before,.portal-side-panel:after{content:"";position:absolute;border:1px solid #ffffff18;border-radius:50%;width:620px;height:620px;right:-170px;top:-160px}
        .portal-side-panel:after{width:420px;height:420px;right:-70px;top:-60px}
        .portal-side-content{position:relative;max-width:500px;color:white}
        .portal-side-content span{font-size:10px;letter-spacing:3px;color:#ff8588;font-weight:700}
        .portal-side-content h2{font-size:clamp(36px,4vw,58px);line-height:1.08;letter-spacing:-1.8px;margin:18px 0;color:#fff}
        .portal-side-content p{max-width:400px;color:#e1e2f5;font-size:15px;line-height:1.8}
        @media(max-width:850px){.portal-shell{grid-template-columns:1fr}.portal-side-panel{display:none}.portal-login-card{padding:44px 28px}.portal-brand{margin-bottom:58px}}
      `}</style>
    </main>
  );
}
