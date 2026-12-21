"use client";

import { useCallback, useEffect, useState } from "react";

type Thread = { thread_id: number; staff_user_id: number; status: string; full_name: string; email: string; staff_id?: string | null; last_message?: string | null; last_message_at?: string | null; unread_count: number };
type Message = { id: number; sender_role: "staff" | "hr"; sender_name: string; body: string; created_at: string };
const fmt = (v?: string | null) => v ? new Date(v).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }) : "";

export default function HrMessagesManager() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [staff, setStaff] = useState<{ full_name: string; email: string; staff_id?: string | null } | null>(null);
  const [items, setItems] = useState<Message[]>([]);
  const [status, setStatus] = useState("open");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadThreads = useCallback(async () => {
    const response = await fetch("/api/hr/messages", { cache: "no-store" });
    if (response.status === 401) { window.location.replace("/hr/login"); return; }
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not load staff messages.");
    setThreads(data.items || []);
    if (selected && !(data.items || []).some((t: Thread) => t.staff_user_id === selected)) setSelected(null);
  }, [selected]);

  const loadConversation = useCallback(async (staffId: number) => {
    const response = await fetch(`/api/hr/messages/${staffId}`, { cache: "no-store" });
    if (response.status === 401) { window.location.replace("/hr/login"); return; }
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not load this conversation.");
    setStaff(data.staff); setItems(data.items || []); setStatus(data.thread?.status || "open");
    await loadThreads();
  }, [loadThreads]);

  useEffect(() => { loadThreads().catch(e => setError(e.message)).finally(() => setLoading(false)); }, [loadThreads]);
  useEffect(() => { if (selected) loadConversation(selected).catch(e => setError(e.message)); }, [selected, loadConversation]);

  async function reply(e: React.FormEvent) {
    e.preventDefault(); if (!selected || !body.trim()) return;
    setSending(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/hr/messages/${selected}/reply`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || "Reply could not be sent.");
      setBody(""); setNotice("Reply sent to staff member."); await loadConversation(selected);
    } catch (e) { setError(e instanceof Error ? e.message : "A connection error occurred."); }
    finally { setSending(false); }
  }

  async function changeStatus(next: string) {
    if (!selected) return;
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/hr/messages/${selected}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || "Status could not be updated.");
      setStatus(next); setNotice(next === "resolved" ? "Conversation marked as resolved." : "Conversation reopened."); await loadThreads();
    } catch (e) { setError(e instanceof Error ? e.message : "A connection error occurred."); }
  }

  return <main className="hr-messages"><header><a href="/hr/dashboard" className="brand"><b>M</b> MALENS HR</a><nav><a href="/hr/staff">Staff management</a><a href="/hr/attendance">Attendance</a></nav></header><section className="content">
    <p className="kicker">HUMAN RESOURCES</p><h1>Staff messages</h1><p className="lead">Private conversations between HR and each Malens employee.</p>
    {notice && <p className="notice" role="status">{notice}</p>}{error && <p className="error" role="alert">{error}</p>}
    <div className="workspace"><aside><div className="list-heading"><strong>Conversations</strong><button onClick={() => loadThreads().catch(e => setError(e.message))}>Refresh</button></div>
      {loading ? <p className="empty">Loading conversations…</p> : threads.length === 0 ? <p className="empty">No staff messages yet.</p> : threads.map(t =>
        <button key={t.staff_user_id} className={selected === t.staff_user_id ? "thread active" : "thread"} onClick={() => setSelected(t.staff_user_id)}>
          <span className="thread-top"><strong>{t.full_name}</strong>{t.unread_count > 0 && <i>{t.unread_count}</i>}</span>
          <small>{t.staff_id || t.email}</small><span className="preview">{t.last_message || "No messages"}</span><span className="thread-bottom">{t.status === "resolved" ? "Resolved" : "Open"} {fmt(t.last_message_at)}</span>
        </button>
      )}</aside>
      <section className="conversation">{!selected ? <div className="empty-state"><strong>Select a conversation</strong><p>Choose an employee on the left to view and reply to their messages.</p></div> : <>
        <div className="conversation-head"><div><h2>{staff?.full_name || "Staff conversation"}</h2><p>{staff?.email} {staff?.staff_id ? "· " + staff.staff_id : ""}</p></div><button className="resolve" onClick={() => changeStatus(status === "resolved" ? "open" : "resolved")}>{status === "resolved" ? "Reopen conversation" : "Mark resolved"}</button></div>
        <div className="history">{items.length === 0 ? <p className="empty">No messages in this conversation yet.</p> : items.map(m =>
          <article key={m.id} className={m.sender_role === "hr" ? "message mine" : "message"}><div className="meta"><strong>{m.sender_role === "hr" ? "You · HR" : m.sender_name}</strong><time>{fmt(m.created_at)}</time></div><p>{m.body}</p></article>
        )}</div>
        <form onSubmit={reply}><label htmlFor="hr-reply">Reply to {staff?.full_name?.split(" ")[0] || "staff member"}</label><textarea id="hr-reply" value={body} onChange={e => setBody(e.target.value)} maxLength={5000} placeholder="Write your reply…" required /><div className="compose-foot"><small>{body.length}/5000 characters</small><button disabled={sending || !body.trim()}>{sending ? "Sending…" : "Send reply"}</button></div></form>
      </>}</section></div>
  </section><style jsx>{`
    .hr-messages{min-height:100vh;background:#f4f6fa;color:#18304d}.hr-messages header{height:72px;background:#fff;border-bottom:1px solid #e4eaf1;padding:0 clamp(20px,6vw,82px);display:flex;align-items:center;justify-content:space-between}.hr-messages header a{font-size:12px;color:#36516f;text-decoration:none;font-weight:700}.brand{display:flex;align-items:center;gap:10px;letter-spacing:1.5px}.brand b{display:grid;place-items:center;width:34px;height:34px;border-radius:8px;background:#173b65;color:#fff;font-size:19px}nav{display:flex;gap:20px}.content{max-width:1350px;margin:auto;padding:44px 24px}.kicker{font-size:10px;letter-spacing:2px;color:#bf3d4a;font-weight:800}h1{font-size:36px;margin:8px 0}.lead{font-size:13px;color:#68798e}.workspace{display:grid;grid-template-columns:320px minmax(0,1fr);gap:16px;margin-top:26px;align-items:start}.workspace aside,.conversation{background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden}.list-heading{height:56px;padding:0 15px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #edf0f4;font-size:12px}.list-heading button{border:0;background:transparent;color:#31557b;font-size:10px;font-weight:800;cursor:pointer}.thread{display:block;width:100%;padding:14px 15px;text-align:left;background:white;border:0;border-bottom:1px solid #edf0f4;cursor:pointer;color:#344d69}.thread.active{background:#edf3fa}.thread-top{display:flex;justify-content:space-between;align-items:center;font-size:12px}.thread-top i{font-style:normal;background:#bf3d4a;color:white;border-radius:20px;padding:3px 7px;font-size:9px}.thread small,.preview,.thread-bottom{display:block;margin-top:6px;font-size:10px;color:#8491a1}.preview{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#53677f}.thread-bottom{font-size:9px}.conversation{padding:18px}.conversation-head{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #edf0f4;padding-bottom:14px}.conversation-head h2{font-size:17px;margin:0 0 5px}.conversation-head p{font-size:10px;color:#8491a1;margin:0}.resolve{border:1px solid #d5deea;border-radius:6px;background:#fff;color:#31557b;padding:9px 12px;font-size:10px;font-weight:800;cursor:pointer}.history{height:380px;overflow:auto;margin:16px 0;padding:14px;background:#f7f9fc;border-radius:9px;display:flex;flex-direction:column;gap:12px}.message{max-width:85%;background:white;border:1px solid #e2e8f0;border-radius:9px;padding:11px 13px}.message.mine{align-self:flex-end;background:#edf3fa}.meta{display:flex;gap:12px;justify-content:space-between;font-size:10px;color:#36516f}.meta time{color:#8995a4}.message p{font-size:12px;line-height:1.65;color:#42566f;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0}.conversation form label{display:block;font-size:11px;font-weight:800;margin-bottom:8px}.conversation textarea{width:100%;min-height:90px;resize:vertical;padding:12px;border:1px solid #d8e0eb;border-radius:8px;font:inherit;font-size:12px;color:#243b57}.compose-foot{display:flex;justify-content:space-between;align-items:center;margin-top:9px}.compose-foot small,.empty{font-size:10px;color:#8995a4}.compose-foot button{border:0;border-radius:7px;padding:10px 16px;background:#173b65;color:white;font-size:10px;font-weight:800;cursor:pointer}.compose-foot button:disabled{opacity:.5}.empty{padding:16px}.empty-state{min-height:520px;display:grid;align-content:center;justify-items:center;text-align:center;color:#53677f}.empty-state p{font-size:12px}.notice,.error{padding:10px 12px;border-radius:6px;font-size:11px}.notice{background:#eaf7f1;color:#18734f}.error{background:#fcecee;color:#a23b46}@media(max-width:800px){.workspace{grid-template-columns:1fr}.workspace aside{max-height:300px;overflow:auto}.conversation{min-width:0}.conversation-head{align-items:flex-start;flex-direction:column}.history{height:330px}}@media(max-width:540px){.content{padding:28px 14px}h1{font-size:30px}.hr-messages header{padding:0 14px}nav{gap:10px}}
  `}</style></main>;
}
