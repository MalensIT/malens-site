"use client";

import { useCallback, useEffect, useState } from "react";

type Shift = { id: number; branch: string; clock_in_at: string; clock_out_at?: string | null; status: string };
const fmt = (value?: string | null) => value ? new Date(value).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }) : "—";

export default function StaffAttendancePanel() {
  const [branches, setBranches] = useState<string[]>([]);
  const [branch, setBranch] = useState("");
  const [active, setActive] = useState<Shift | null>(null);
  const [history, setHistory] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return; const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, [active]);
  const elapsed = active ? Math.max(0, Math.floor((now - new Date(active.clock_in_at).getTime()) / 1000)) : 0;
  const timerText = [Math.floor(elapsed / 3600), Math.floor((elapsed % 3600) / 60), elapsed % 60].map(v => String(v).padStart(2, "0")).join(":");

  const load = useCallback(async () => {
    const [currentResponse, historyResponse] = await Promise.all([
      fetch("/api/staff/attendance/current", { cache: "no-store" }),
      fetch("/api/staff/attendance/history", { cache: "no-store" }),
    ]);
    if (currentResponse.status === 401 || historyResponse.status === 401) { window.location.replace("/staff/login"); return; }
    const [current, past] = await Promise.all([currentResponse.json(), historyResponse.json()]);
    if (!currentResponse.ok || !historyResponse.ok) throw new Error(current.detail || past.detail || "Could not load attendance.");
    setActive(current.active_shift); setBranches(current.branches || []); setHistory(past.items || []);
    if (!branch && current.branches?.length) setBranch(current.branches[0]);
  }, [branch]);

  useEffect(() => { load().catch(e => setError(e.message)).finally(() => setLoading(false)); }, [load]);

  async function act(kind: "clock-in" | "clock-out") {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/staff/attendance/${kind}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: kind === "clock-in" ? JSON.stringify({ branch }) : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Attendance action failed.");
      setNotice(kind === "clock-in" ? `Clock-in recorded for ${result.branch} branch.` : `Clock-out recorded for ${result.branch} branch.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "A connection error occurred."); }
    finally { setBusy(false); }
  }

  return <section className="attendance-panel">
    <div className="attendance-heading"><div><p className="attendance-kicker">DAILY ATTENDANCE</p><h2>Clock in &amp; out</h2><p>Choose your work branch before starting a shift. Your time is recorded automatically.</p></div><span className={active ? "shift-pill on" : "shift-pill"}>{active ? "Shift in progress" : "Not clocked in"}</span></div>
    {notice && <p className="attendance-notice" role="status">{notice}</p>}
    {error && <p className="attendance-error" role="alert">{error}</p>}
    <div className="attendance-action">
      <div className="branch-field"><label htmlFor="attendance-branch">Work branch</label><select id="attendance-branch" value={active?.branch || branch} disabled={!!active || busy || loading} onChange={e => setBranch(e.target.value)}>{branches.map(b => <option key={b}>{b}</option>)}</select><small>{active ? "Branch is locked until you clock out." : "Select the branch where you are working today."}</small></div>
      {active ? <div className="shift-current"><span>Clocked in at</span><strong>{fmt(active.clock_in_at)}</strong><div className="live-timer"><small>TIME ON SHIFT</small><strong>{timerText}</strong></div><button className="clock-out" onClick={() => act("clock-out")} disabled={busy}>{busy ? "Saving…" : "Clock out"}</button></div>
      : <button className="clock-in" onClick={() => act("clock-in")} disabled={busy || loading || !branch}>{busy ? "Saving…" : "Clock in"}</button>}
    </div>
    <div className="attendance-history"><div className="history-title"><h3>My attendance history</h3><span>Latest 50 shifts</span></div>
      {loading ? <p className="attendance-muted">Loading your records…</p> : history.length === 0 ? <p className="attendance-muted">Your attendance records will appear here after your first clock-in.</p> :
      <div className="attendance-table-wrap"><table><thead><tr><th>Branch</th><th>Clock-in</th><th>Clock-out</th><th>Status</th></tr></thead><tbody>{history.map(s => <tr key={s.id}><td>{s.branch}</td><td>{fmt(s.clock_in_at)}</td><td>{fmt(s.clock_out_at)}</td><td><span className={s.clock_out_at ? "record-status complete" : "record-status open"}>{s.clock_out_at ? "Completed" : "In progress"}</span></td></tr>)}</tbody></table></div>}
    </div>
    <style jsx>{`
      .attendance-panel{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:25px;margin-top:26px;box-shadow:0 10px 30px #173b6508}
      .attendance-heading{display:flex;justify-content:space-between;gap:18px;align-items:flex-start}.attendance-kicker{font-size:10px;letter-spacing:1.8px;font-weight:800;color:#bf3d4a;margin:0 0 8px}.attendance-heading h2{font-size:21px;margin:0 0 7px}.attendance-heading p:not(.attendance-kicker){font-size:12px;color:#718096;line-height:1.6;margin:0}
      .shift-pill,.record-status{font-size:10px;font-weight:800;padding:7px 10px;border-radius:30px;background:#f1f4f8;color:#63748a;white-space:nowrap}.shift-pill.on,.record-status.open{background:#fff3df;color:#946216}.record-status.complete{background:#e9f6ef;color:#18734f}
      .attendance-action{display:flex;align-items:end;gap:18px;margin:25px 0;padding:20px;background:#f7f9fc;border-radius:10px}.branch-field{flex:1;max-width:360px}.branch-field label{display:block;font-size:11px;font-weight:800;margin-bottom:8px}.branch-field select{height:43px;width:100%;padding:0 12px;border:1px solid #d8e0eb;border-radius:7px;background:#fff;color:#243b57}.branch-field small{display:block;color:#8793a3;font-size:10px;margin-top:7px}
      .clock-in,.clock-out{height:43px;padding:0 22px;border:0;border-radius:7px;background:#173b65;color:white;font-size:12px;font-weight:800;cursor:pointer}.clock-out{background:#a73543}.clock-in:disabled,.clock-out:disabled{opacity:.6;cursor:wait}.shift-current{display:flex;align-items:center;gap:15px;flex-wrap:wrap}.shift-current span{font-size:11px;color:#718096}.shift-current strong{font-size:12px}.live-timer{display:grid;gap:3px;padding:8px 12px;background:#eaf6ef;border-radius:7px}.live-timer small{font-size:8px;letter-spacing:1px;color:#26724f;font-weight:800}.live-timer strong{font-size:20px;font-variant-numeric:tabular-nums;color:#176343}
      .attendance-history{margin-top:25px}.history-title{display:flex;justify-content:space-between;align-items:center}.history-title h3{font-size:15px}.history-title span,.attendance-muted{font-size:10px;color:#8995a4}.attendance-table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;text-align:left;font-size:11px}th{color:#8793a3;font-size:9px;text-transform:uppercase;letter-spacing:.7px}th,td{padding:13px 10px;border-bottom:1px solid #edf0f4}td{color:#42566f;white-space:nowrap}.attendance-notice,.attendance-error{padding:10px 12px;border-radius:6px;font-size:11px}.attendance-notice{background:#eaf7f1;color:#18734f}.attendance-error{background:#fcecee;color:#a23b46}
      @media(max-width:620px){.attendance-panel{padding:18px}.attendance-heading{display:block}.shift-pill{display:inline-block;margin-top:12px}.attendance-action{align-items:stretch;flex-direction:column}.branch-field{max-width:none}.clock-in,.clock-out{width:100%}}
    `}</style>
  </section>;
}
