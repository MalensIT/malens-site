"use client";

import { useEffect, useState } from "react";
import StaffAttendancePanel from "@/components/StaffAttendancePanel";
import StaffMessagesPanel from "@/components/StaffMessagesPanel";
import StaffLeavePanel from "@/components/StaffLeavePanel";

type Role = "staff" | "hr";
type PortalUser = { id: number; email: string; full_name: string; role: Role; staff_id?: string | null; department?: string | null };

export default function PortalHome({ role }: { role: Role }) {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/${role}/session`, { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to verify your session.");
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        if (!data.authenticated) {
          window.location.replace(`/${role}/login`);
          return;
        }
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError("We could not verify your session. Please sign in again.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [role]);

  useEffect(() => {
    if (role !== "hr") return;
    fetch("/api/hr/leave", { cache: "no-store" }).then(async response => { if (response.ok) { const data = await response.json(); setPendingLeaveCount(Number(data.pending_count || 0)); } }).catch(() => {});
  }, [role]);

  async function signOut() {
    await fetch(`/api/${role}/logout`, { method: "POST", credentials: "same-origin" });
    window.location.replace(`/${role}/login`);
  }

  const isHr = role === "hr";
  return (
    <main className="portal-home">
      <header className="portal-home-header">
        <a href="/" className="portal-home-brand" aria-label="Malens Diagnostics home"><img src="/images/logo.png" alt="Malens logo" /><span><strong>MALENS</strong><small>DIAGNOSTIC & HEALTHCARE SERVICES</small></span></a>
        <button onClick={signOut}>Sign out</button>
      </header>
      <section className="portal-home-content">
        {loading ? <p>Checking your secure session…</p> : error ? <p role="alert">{error}</p> : (
          <>
            <p className="portal-home-kicker">{isHr ? "HUMAN RESOURCES" : "STAFF WORKSPACE"}</p>
            <h1>Welcome{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}.</h1>
            <p className="portal-home-description">
              {isHr
                ? "Your HR workspace for staff access and workforce attendance."
                : "Your private staff workspace for daily attendance and HR communication."}
            </p>
            {isHr && <div className="portal-home-links"><a className="portal-home-action" href="/hr/staff">Manage staff and send invitations →</a><a className="portal-home-action secondary" href="/hr/attendance">View attendance →</a><a className="portal-home-action secondary" href="/hr/messages">Staff messages →</a><a className="portal-home-action secondary leave-link" href="/hr/leave">Manage annual leave <span>{pendingLeaveCount} pending</span> →</a></div>}
            {isHr ? <div className="portal-home-panel">
              <h2>HR workspace</h2>
              <ul><li>Invite and manage staff accounts</li><li>Review attendance by branch and employee</li><li>Identify missing clock-outs</li><li>Export attendance records for Excel</li><li>Read and reply to private staff messages</li></ul>
              {user?.email && <p className="portal-home-account">Signed in as {user.email}</p>}
            </div> : <><StaffAttendancePanel /><StaffLeavePanel /><StaffMessagesPanel /></>}
            {isHr && <p className="portal-home-account">Signed in as {user?.email}</p>}
          </>
        )}
      </section>
      <style jsx>{`
        .portal-home{min-height:100vh;background:#f4f6fa;color:#152b47}
        .portal-home-header{min-height:78px;padding:10px clamp(22px,6vw,88px);background:#fff;border-bottom:1px solid #e5eaf1;display:flex;align-items:center;justify-content:space-between}
        .portal-home-brand{display:flex;align-items:center;gap:13px;text-decoration:none;color:#173b65;letter-spacing:1.5px}.portal-home-brand img{width:48px;height:48px;object-fit:contain;border-radius:10px;background:#fff}.portal-home-brand strong{display:block;font-size:14px}.portal-home-brand small{display:block;margin-top:3px;font-size:8px;letter-spacing:1px;color:#748398}
        
        .portal-home-header button{border:1px solid #d5deea;background:white;color:#29415e;border-radius:9px;padding:11px 17px;font-weight:700;cursor:pointer}
        .portal-home-content{max-width:1040px;margin:0 auto;padding:64px 28px}
        .portal-home-kicker{font-size:10px;letter-spacing:2px;font-weight:800;color:#bf3e4a}
        h1{font-size:clamp(34px,5vw,46px);letter-spacing:-1.5px;margin:10px 0}
        .portal-home-description{color:#65758a;line-height:1.7;max-width:650px}
        .portal-home-panel{background:white;border:1px solid #e2e8f0;border-radius:14px;padding:28px;margin-top:36px;box-shadow:0 12px 35px #152b4709}
        .portal-home-panel h2{font-size:17px;margin:0 0 18px}
        .portal-home-panel ul{padding-left:20px;color:#52647a;line-height:2}
        .portal-home-links{display:flex;gap:10px;flex-wrap:wrap}.portal-home-action.secondary{background:#fff;color:#173b65;border:1px solid #d5deea}.portal-home-action{display:inline-flex;margin-top:18px;padding:12px 16px;background:#173b65;color:#fff;text-decoration:none;border-radius:7px;font-size:12px;font-weight:700}
        .leave-link span{display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;margin:0 5px;padding:0 5px;border-radius:20px;background:#fff0d8;color:#8a5b0b;font-size:10px;font-weight:800}.portal-home-account{border-top:1px solid #edf0f4;padding-top:16px;margin:20px 0 0;color:#8390a1;font-size:12px}
      `}</style>
    </main>
  );
}
