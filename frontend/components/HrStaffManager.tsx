"use client";

import { FormEvent, useEffect, useState } from "react";

type Invitation = {
  id: number;
  email: string;
  full_name: string;
  staff_id?: string | null;
  department?: string | null;
  created_at: string;
  expires_at: number;
  used_at?: string | null;
  revoked_at?: string | null;
};

export default function HrStaffManager() {
  const [items, setItems] = useState<Invitation[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [staffId, setStaffId] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function loadInvitations() {
    const response = await fetch("/api/hr/invitations", { cache: "no-store" });
    if (response.status === 401) {
      window.location.replace("/hr/login");
      return;
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Could not load invitations.");
    setItems(result.items || []);
  }

  useEffect(() => {
    loadInvitations().catch((err) => setError(err.message || "Could not load invitations."))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSending(true);
    try {
      const response = await fetch("/api/hr/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, staff_id: staffId, department }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Could not send the invitation.");
      setNotice(`Invitation sent to ${result.email}.`);
      setFullName("");
      setEmail("");
      setStaffId("");
      setDepartment("");
      await loadInvitations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="hr-staff-shell">
      <header className="hr-staff-header">
        <a href="/hr/dashboard" className="hr-staff-brand"><span>M</span><strong>MALENS HR</strong></a>
        <a href="/hr/dashboard">Back to dashboard</a>
      </header>
      <section className="hr-staff-content">
        <p className="hr-staff-kicker">PEOPLE MANAGEMENT</p>
        <h1>Staff invitations</h1>
        <p className="hr-staff-lead">Invite team members to create their own secure Staff Portal accounts. Each invitation expires after 48 hours and can only be used once.</p>
        <div className="hr-staff-grid">
          <form className="hr-invite-card" onSubmit={submit}>
            <h2>Invite a staff member</h2>
            <label htmlFor="staff-name">Full name</label>
            <input id="staff-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
            <label htmlFor="staff-email">Work email address</label>
            <input id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <div className="hr-invite-row">
              <div><label htmlFor="staff-number">Staff ID</label><input id="staff-number" value={staffId} onChange={(e) => setStaffId(e.target.value)} /></div>
              <div><label htmlFor="staff-department">Department</label><input id="staff-department" value={department} onChange={(e) => setDepartment(e.target.value)} /></div>
            </div>
            {notice && <p className="hr-notice" role="status">{notice}</p>}
            {error && <p className="hr-error" role="alert">{error}</p>}
            <button type="submit" disabled={sending}>{sending ? "Sending invitation…" : "Send invitation"}</button>
            <small>The invitation is sent from the Malens HR mailbox.</small>
          </form>
          <section className="hr-invites-card">
            <div className="hr-invites-heading"><h2>Recent invitations</h2><span>{items.length} shown</span></div>
            {loading ? <p className="hr-muted">Loading invitations…</p> : items.length === 0 ? (
              <p className="hr-muted">No invitations have been created yet.</p>
            ) : (
              <div className="hr-invite-list">
                {items.map((item) => {
                  const status = item.used_at ? "Activated" : item.revoked_at ? "Revoked" : item.expires_at * 1000 < Date.now() ? "Expired" : "Pending";
                  return <article className="hr-invite-item" key={item.id}>
                    <div><strong>{item.full_name}</strong><p>{item.email}</p><small>{item.staff_id || "No staff ID"}{item.department ? ` · ${item.department}` : ""}</small></div>
                    <span className={`hr-status ${status.toLowerCase()}`}>{status}</span>
                  </article>;
                })}
              </div>
            )}
          </section>
        </div>
      </section>
      <style jsx>{`
        .hr-staff-shell{min-height:100vh;background:#f4f6fa;color:#18304d}
        .hr-staff-header{height:72px;background:white;border-bottom:1px solid #e4eaf1;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(20px,6vw,82px)}
        .hr-staff-header a{color:#36516f;text-decoration:none;font-size:12px;font-weight:700}
        .hr-staff-brand{display:flex;align-items:center;gap:10px;letter-spacing:1.5px}
        .hr-staff-brand span{display:grid;place-items:center;width:34px;height:34px;border-radius:8px;background:#173b65;color:white;font-size:19px}
        .hr-staff-content{max-width:1160px;margin:auto;padding:58px 24px}
        .hr-staff-kicker{font-size:10px;letter-spacing:2px;font-weight:800;color:#bf3d4a}
        h1{font-size:38px;letter-spacing:-1px;margin:8px 0}
        .hr-staff-lead{color:#68798e;line-height:1.7;max-width:690px;font-size:13px;margin-bottom:30px}
        .hr-staff-grid{display:grid;grid-template-columns:minmax(300px,.85fr) minmax(360px,1.15fr);gap:22px;align-items:start}
        .hr-invite-card,.hr-invites-card{background:white;border:1px solid #e2e8f0;border-radius:13px;padding:25px;box-shadow:0 10px 30px #173b6508}
        h2{font-size:16px;margin:0 0 20px}
        label{display:block;font-size:11px;font-weight:700;margin:14px 0 7px}
        input{height:43px;width:100%;border:1px solid #d8e0eb;border-radius:7px;padding:0 11px;font:inherit;font-size:12px;outline:none}
        input:focus{border-color:#315d88;box-shadow:0 0 0 3px #315d8815}
        .hr-invite-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        .hr-invite-card button{height:45px;width:100%;border:0;border-radius:7px;background:#173b65;color:white;font-size:12px;font-weight:700;margin-top:20px;cursor:pointer}
        .hr-invite-card button:disabled{opacity:.6;cursor:wait}
        .hr-invite-card small{display:block;color:#8793a3;font-size:10px;margin-top:12px}
        .hr-notice{color:#18734f;background:#eaf7f1;padding:10px;border-radius:6px;font-size:11px}
        .hr-error{color:#b42332;font-size:11px}
        .hr-invites-heading{display:flex;align-items:center;justify-content:space-between}
        .hr-invites-heading span{font-size:10px;color:#8793a3}
        .hr-muted{font-size:12px;color:#8290a2}
        .hr-invite-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 0;border-top:1px solid #edf0f4}
        .hr-invite-item strong{font-size:12px}
        .hr-invite-item p{font-size:11px;color:#64758a;margin:4px 0}
        .hr-invite-item small{font-size:10px;color:#8a96a5}
        .hr-status{font-size:9px;font-weight:800;padding:6px 8px;border-radius:20px;background:#f0f3f7;color:#64758a;white-space:nowrap}
        .hr-status.pending{background:#fff4df;color:#986514}
        .hr-status.activated{background:#e8f6ef;color:#18734f}
        .hr-status.revoked,.hr-status.expired{background:#fcecee;color:#a23b46}
        @media(max-width:820px){.hr-staff-grid{grid-template-columns:1fr}.hr-staff-content{padding:40px 18px}}
      `}</style>
    </main>
  );
}
