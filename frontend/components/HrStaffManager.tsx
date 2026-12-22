"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Invitation = {
  id: number; email: string; full_name: string; staff_id?: string | null;
  department?: string | null; created_at: string; expires_at: number;
  used_at?: string | null; revoked_at?: string | null;
};
type AccountRequest = { id: number; email: string; status: "pending" | "approved" | "declined"; requested_at: string; reviewed_at?: string | null; };
type StaffMember = {
  id: number; email: string; full_name: string; staff_id?: string | null;
  department?: string | null; leave_category?: string; is_active: number | boolean; created_at: string;
  last_login_at?: string | null;
};

export default function HrStaffManager() {
  const [items, setItems] = useState<Invitation[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [requests, setRequests] = useState<AccountRequest[]>([]);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [staffId, setStaffId] = useState("");
  const [department, setDepartment] = useState("");
  const [leaveCategory, setLeaveCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [changingId, setChangingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    const [invitesResponse, staffResponse, requestsResponse] = await Promise.all([
      fetch("/api/hr/invitations", { cache: "no-store" }),
      fetch("/api/hr/staff", { cache: "no-store" }),
      fetch("/api/hr/account-requests", { cache: "no-store" }),
    ]);
    if (invitesResponse.status === 401 || staffResponse.status === 401 || requestsResponse.status === 401) {
      window.location.replace("/hr/login");
      return;
    }
    const [invites, members, requested] = await Promise.all([invitesResponse.json(), staffResponse.json(), requestsResponse.json()]);
    if (!invitesResponse.ok) throw new Error(invites.detail || "Could not load invitations.");
    if (!staffResponse.ok) throw new Error(members.detail || "Could not load staff accounts.");
    if (!requestsResponse.ok) throw new Error(requested.detail || "Could not load account requests.");
    setItems(invites.items || []);
    setStaff(members.items || []);
    setRequests(requested.items || []);
  }, []);

  useEffect(() => {
    loadData().catch((err) => setError(err.message || "Could not load staff data."))
      .finally(() => setLoading(false));
  }, [loadData]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); setSending(true);
    try {
      const response = await fetch("/api/hr/invitations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, staff_id: staffId, department, leave_category: leaveCategory }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Could not send the invitation.");
      setNotice(`Invitation sent to ${result.email}.`);
      setFullName(""); setEmail(""); setStaffId(""); setDepartment(""); setLeaveCategory("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred.");
    } finally { setSending(false); }
  }

  async function reviewRequest(item: AccountRequest, decision: "approve" | "decline") {
    let details = { full_name: "", staff_id: "", department: "", leave_category: "" };
    if (decision === "approve") {
      const full_name = window.prompt(`Enter the full name for ${item.email}:`);
      if (!full_name || full_name.trim().length < 2) return;
      const staff_id = window.prompt("Staff ID (optional):") || "";
      const department = window.prompt("Department (optional):") || "";
      const choice = window.prompt("Enter SKILLED (14 calendar days) or UNSKILLED (7 calendar days):");
      if (!choice) return;
      const leave_category = choice.trim().toLowerCase();
      if (leave_category !== "skilled" && leave_category !== "unskilled") {
        window.alert("Please enter SKILLED or UNSKILLED.");
        return;
      }
      details = { full_name: full_name.trim(), staff_id: staff_id.trim(), department: department.trim(), leave_category };
    } else if (!window.confirm(`Decline the account request from ${item.email}?`)) return;
    setReviewingId(item.id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/hr/account-requests/${item.id}/review`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, ...details }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Could not review this request.");
      setNotice(decision === "approve" ? `Approved. A secure setup email has been sent to ${item.email}.` : `Request from ${item.email} declined.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred.");
    } finally { setReviewingId(null); }
  }

  async function changeStatus(member: StaffMember) {
    const currentlyActive = member.is_active === true || member.is_active === 1;
    const nextStatus = !currentlyActive;
    const verb = nextStatus ? "reactivate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${verb} ${member.full_name}'s account?`)) return;
    setError(""); setNotice(""); setChangingId(member.id);
    try {
      const response = await fetch(`/api/hr/staff/${member.id}/status`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Could not update this account.");
      setNotice(`${member.full_name}'s account has been ${nextStatus ? "reactivated" : "deactivated"}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "A connection error occurred.");
    } finally { setChangingId(null); }
  }

  return (
    <main className="hr-staff-shell">
      <header className="hr-staff-header">
        <a href="/hr/dashboard" className="hr-staff-brand"><span>M</span><strong>MALENS HR</strong></a>
        <a href="/hr/dashboard">Back to dashboard</a>
      </header>
      <section className="hr-staff-content">
        <p className="hr-staff-kicker">PEOPLE MANAGEMENT</p>
        <h1>Staff management</h1>
        <p className="hr-staff-lead">Invite team members, track account activation and manage access to the private Malens Staff Portal.</p>
        {notice && <p className="hr-notice" role="status">{notice}</p>}
        {error && <p className="hr-error" role="alert">{error}</p>}
        <section className="hr-invites-card account-requests-card">
          <div className="hr-invites-heading"><h2>New account requests</h2><span>{requests.filter((item) => item.status === "pending").length} awaiting review</span></div>
          {requests.filter((item) => item.status === "pending").length === 0 ? <p className="hr-muted">There are no account requests awaiting review.</p> : (
            <div className="hr-invite-list">
              {requests.filter((item) => item.status === "pending").map((item) => (
                <article className="hr-invite-item" key={item.id}>
                  <div><strong>{item.email}</strong><small>Requested {new Date(item.requested_at).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}</small></div>
                  <div className="request-actions">
                    <button className="approve-button" disabled={reviewingId === item.id} onClick={() => reviewRequest(item, "approve")}>{reviewingId === item.id ? "Processing…" : "Approve"}</button>
                    <button className="status-button" disabled={reviewingId === item.id} onClick={() => reviewRequest(item, "decline")}>Decline</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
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
            <label htmlFor="staff-category">Staff category</label>
            <select id="staff-category" value={leaveCategory} onChange={(e) => setLeaveCategory(e.target.value)} required>
              <option value="">Select staff category</option>
              <option value="skilled">Skilled — 14 calendar days</option>
              <option value="unskilled">Unskilled — 7 calendar days</option>
            </select>
            <button type="submit" disabled={sending}>{sending ? "Sending invitation…" : "Send invitation"}</button>
            <small>Invitations are sent from the Malens HR mailbox and expire after 48 hours.</small>
          </form>
          <section className="hr-invites-card">
            <div className="hr-invites-heading"><h2>Staff accounts</h2><span>{staff.length} total</span></div>
            {loading ? <p className="hr-muted">Loading staff accounts…</p> : staff.length === 0 ? (
              <p className="hr-muted">No staff accounts have been activated yet. Send an invitation to get started.</p>
            ) : <div className="hr-invite-list">
              {staff.map((member) => {
                const active = member.is_active === true || member.is_active === 1;
                return <article className="hr-invite-item" key={member.id}>
                  <div className="member-info">
                    <strong>{member.full_name}</strong><p>{member.email}</p>
                    <small>{member.staff_id || "No staff ID"}{member.department ? ` · ${member.department}` : ""}</small>
                    <small className="last-login">{member.last_login_at ? `Last login: ${new Date(member.last_login_at).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}` : "Not signed in yet"}</small>
                  </div>
                  <div className="member-actions">
                    <span className={`hr-status ${active ? "activated" : "revoked"}`}>{active ? "Active" : "Inactive"}</span>
                    <button className="status-button" disabled={changingId === member.id} onClick={() => changeStatus(member)}>{changingId === member.id ? "Saving…" : active ? "Deactivate" : "Reactivate"}</button>
                  </div>
                </article>;
              })}
            </div>}
          </section>
        </div>
        <section className="hr-invites-card history-card">
          <div className="hr-invites-heading"><h2>Recent invitations</h2><span>{items.length} shown</span></div>
          {loading ? <p className="hr-muted">Loading invitations…</p> : items.length === 0 ? (
            <p className="hr-muted">No invitations have been created yet.</p>
          ) : <div className="hr-invite-list">
            {items.map((item) => {
              const status = item.used_at ? "Activated" : item.revoked_at ? "Revoked" : item.expires_at * 1000 < Date.now() ? "Expired" : "Pending";
              return <article className="hr-invite-item" key={item.id}>
                <div><strong>{item.full_name}</strong><p>{item.email}</p><small>{item.staff_id || "No staff ID"}{item.department ? ` · ${item.department}` : ""}</small></div>
                <span className={`hr-status ${status.toLowerCase()}`}>{status}</span>
              </article>;
            })}
          </div>}
        </section>
      </section>
      <style jsx>{`
        .hr-staff-shell{min-height:100vh;background:#f4f6fa;color:#18304d}
        .hr-staff-header{height:72px;background:white;border-bottom:1px solid #e4eaf1;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(20px,6vw,82px)}
        .hr-staff-header a{color:#36516f;text-decoration:none;font-size:12px;font-weight:700}
        .hr-staff-brand{display:flex;align-items:center;gap:10px;letter-spacing:1.5px}
        .hr-staff-brand span{display:grid;place-items:center;width:34px;height:34px;border-radius:8px;background:#173b65;color:white;font-size:19px}
        .hr-staff-content{max-width:1160px;margin:auto;padding:48px 24px}
        .hr-staff-kicker{font-size:10px;letter-spacing:2px;font-weight:800;color:#bf3d4a}
        h1{font-size:38px;letter-spacing:-1px;margin:8px 0}
        .hr-staff-lead{color:#68798e;line-height:1.7;max-width:690px;font-size:13px;margin-bottom:25px}
        .hr-staff-grid{display:grid;grid-template-columns:minmax(300px,.8fr) minmax(360px,1.2fr);gap:22px;align-items:start}
        .hr-invite-card,.hr-invites-card{background:white;border:1px solid #e2e8f0;border-radius:13px;padding:25px;box-shadow:0 10px 30px #173b6508}
        h2{font-size:16px;margin:0 0 20px}
        label{display:block;font-size:11px;font-weight:700;margin:14px 0 7px}
        input,select{height:43px;width:100%;border:1px solid #d8e0eb;border-radius:7px;padding:0 11px;font:inherit;font-size:12px;outline:none;background:white;color:#18304d}
        input:focus,select:focus{border-color:#315d88;box-shadow:0 0 0 3px #315d8815}
        .hr-invite-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        .hr-invite-card>button{height:45px;width:100%;border:0;border-radius:7px;background:#173b65;color:white;font-size:12px;font-weight:700;margin-top:20px;cursor:pointer}
        button:disabled{opacity:.6;cursor:wait}
        .hr-invite-card small{display:block;color:#8793a3;font-size:10px;margin-top:12px}
        .hr-notice{color:#18734f;background:#eaf7f1;padding:10px 13px;border-radius:6px;font-size:11px;margin:0 0 16px}
        .hr-error{color:#b42332;background:#fcecee;padding:10px 13px;border-radius:6px;font-size:11px;margin:0 0 16px}
        .hr-invites-heading{display:flex;align-items:center;justify-content:space-between}
        .hr-invites-heading span{font-size:10px;color:#8793a3}
        .hr-muted{font-size:12px;color:#8290a2;line-height:1.6}
        .hr-invite-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 0;border-top:1px solid #edf0f4}
        .hr-invite-item strong{font-size:12px}
        .hr-invite-item p{font-size:11px;color:#64758a;margin:4px 0}
        .hr-invite-item small{font-size:10px;color:#8a96a5;display:block}
        .last-login{margin-top:5px}
        .member-actions{display:flex;flex-direction:column;align-items:flex-end;gap:8px}
        .hr-status{font-size:9px;font-weight:800;padding:6px 8px;border-radius:20px;background:#f0f3f7;color:#64758a;white-space:nowrap}
        .hr-status.pending{background:#fff4df;color:#986514}
        .hr-status.activated{background:#e8f6ef;color:#18734f}
        .hr-status.revoked,.hr-status.expired{background:#fcecee;color:#a23b46}
        .status-button{border:1px solid #d9e1eb;background:white;color:#36516f;border-radius:6px;padding:7px 9px;font-size:10px;font-weight:700;cursor:pointer}
        .account-requests-card{margin:0 0 22px}
        .request-actions{display:flex;gap:8px;align-items:center}
        .approve-button{border:0;background:#173b65;color:#fff;border-radius:6px;padding:8px 11px;font-size:10px;font-weight:800;cursor:pointer}
        .approve-button:disabled,.status-button:disabled{opacity:.55;cursor:wait}
        .history-card{margin-top:22px}
        @media(max-width:820px){.hr-staff-grid{grid-template-columns:1fr}.hr-staff-content{padding:36px 18px}}
      `}</style>
    </main>
  );
}
