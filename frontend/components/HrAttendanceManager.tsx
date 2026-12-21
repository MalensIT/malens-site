"use client";

import { useCallback, useEffect, useState } from "react";

type Attendance = { id: number; user_id: number; full_name: string; email: string; staff_id?: string | null; branch: string; clock_in_at: string; clock_out_at?: string | null; status: string };
const fmt = (v?: string | null) => v ? new Date(v).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }) : "Missing clock-out";

export default function HrAttendanceManager() {
  const [items,setItems]=useState<Attendance[]>([]); const [branches,setBranches]=useState<string[]>([]);
  const [from,setFrom]=useState(""); const [to,setTo]=useState(""); const [branch,setBranch]=useState(""); const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  const load=useCallback(async()=>{
    const params=new URLSearchParams(); if(from)params.set("date_from",from); if(to)params.set("date_to",to); if(branch)params.set("branch",branch);
    const response=await fetch("/api/hr/attendance?"+params.toString(),{cache:"no-store"});
    if(response.status===401){window.location.replace("/hr/login");return;}
    const data=await response.json(); if(!response.ok)throw new Error(data.detail||"Could not load attendance.");
    setItems(data.items||[]);setBranches(data.branches||[]);
  },[from,to,branch]);
  useEffect(()=>{load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[load]);
  function exportCsv(){
    const headers=["Staff name","Email","Staff ID","Branch","Clock-in (WAT)","Clock-out (WAT)","Status"];
    const rows=items.map(x=>[x.full_name,x.email,x.staff_id||"",x.branch,fmt(x.clock_in_at),x.clock_out_at?fmt(x.clock_out_at):"",x.clock_out_at?"Completed":"Missing clock-out"]);
    const csv=[headers,...rows].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download="malens-attendance.csv";a.click();URL.revokeObjectURL(url);
  }
  return <main className="hr-attendance"><header><a href="/hr/dashboard" className="brand"><b>M</b> MALENS HR</a><a href="/hr/staff">Staff management</a></header><section className="content">
    <p className="kicker">WORKFORCE OPERATIONS</p><h1>Attendance management</h1><p className="lead">Review staff clock-ins and clock-outs across all six Malens branches. Times are displayed in West Africa Time.</p>
    <div className="filters"><label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><label>Branch<select value={branch} onChange={e=>setBranch(e.target.value)}><option value="">All branches</option>{branches.map(b=><option key={b}>{b}</option>)}</select></label><button onClick={()=>load().catch(e=>setError(e.message))}>Apply filters</button><button className="export" onClick={exportCsv} disabled={!items.length}>Export CSV for Excel</button></div>
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="summary"><strong>{items.length}</strong><span>attendance records shown</span><strong>{items.filter(x=>!x.clock_out_at).length}</strong><span>missing clock-outs</span></div>
    <div className="table-card">{loading?<p>Loading attendance…</p>:items.length===0?<p className="empty">No attendance records match these filters.</p>:<div className="table-wrap"><table><thead><tr><th>Staff member</th><th>Staff ID</th><th>Branch</th><th>Clock-in</th><th>Clock-out</th><th>Status</th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td><strong>{x.full_name}</strong><small>{x.email}</small></td><td>{x.staff_id||"—"}</td><td>{x.branch}</td><td>{fmt(x.clock_in_at)}</td><td>{fmt(x.clock_out_at)}</td><td><span className={x.clock_out_at?"done":"missing"}>{x.clock_out_at?"Completed":"Missing clock-out"}</span></td></tr>)}</tbody></table></div>}</div>
  </section><style jsx>{`
    .hr-attendance{min-height:100vh;background:#f4f6fa;color:#18304d}.hr-attendance header{height:72px;background:#fff;border-bottom:1px solid #e4eaf1;padding:0 clamp(20px,6vw,82px);display:flex;align-items:center;justify-content:space-between}.hr-attendance header a{font-size:12px;color:#36516f;text-decoration:none;font-weight:700}.brand{display:flex;align-items:center;gap:10px;letter-spacing:1.5px}.brand b{display:grid;place-items:center;width:34px;height:34px;border-radius:8px;background:#173b65;color:#fff;font-size:19px}
    .content{max-width:1250px;margin:auto;padding:48px 24px}.kicker{font-size:10px;letter-spacing:2px;color:#bf3d4a;font-weight:800}h1{font-size:38px;letter-spacing:-1px;margin:8px 0}.lead{font-size:13px;color:#68798e;line-height:1.7}.filters{display:flex;align-items:end;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin:25px 0}.filters label{display:grid;gap:7px;font-size:10px;font-weight:800;color:#53657b}.filters input,.filters select{height:40px;min-width:145px;border:1px solid #d8e0eb;border-radius:6px;padding:0 9px;color:#243b57;background:#fff}.filters button{height:40px;border:0;border-radius:6px;padding:0 14px;background:#173b65;color:#fff;font-size:11px;font-weight:800;cursor:pointer}.filters button.export{background:#26724f}.filters button:disabled{opacity:.5}.summary{display:flex;align-items:center;gap:9px;color:#78869a;font-size:11px;margin:20px 0}.summary strong{font-size:20px;color:#173b65;margin-left:12px}.table-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:8px;overflow:hidden}.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;text-align:left;font-size:11px;min-width:850px}th{font-size:9px;color:#8793a3;text-transform:uppercase;letter-spacing:.6px}th,td{padding:15px 12px;border-bottom:1px solid #edf0f4}td{color:#42566f;white-space:nowrap}td small{display:block;color:#8995a4;margin-top:5px}.done,.missing{font-size:9px;font-weight:800;padding:6px 8px;border-radius:20px;background:#eaf6ef;color:#18734f}.missing{background:#fff1df;color:#986514}.empty,.table-card>p{padding:20px;color:#8793a3;font-size:12px}.error{background:#fcecee;color:#a23b46;padding:10px;border-radius:6px;font-size:11px}@media(max-width:700px){.content{padding:32px 16px}h1{font-size:30px}.summary{flex-wrap:wrap}}
  `}</style></main>;
}
