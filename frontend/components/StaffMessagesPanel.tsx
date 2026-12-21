"use client";

import { useCallback, useEffect, useState } from "react";

type Message = { id: number; sender_role: "staff" | "hr"; sender_name: string; body: string; created_at: string };
const fmt = (v: string) => new Date(v).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });

export default function StaffMessagesPanel() {
  const [items, setItems] = useState<Message[]>([]);
  const [status, setStatus] = useState("open");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/staff/messages", { cache: "no-store" });
    if (response.status === 401) { window.location.replace("/staff/login"); return; }
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not load your messages.");
    setItems(data.items || []);
    setStatus(data.thread?.status || "open");
  }, []);

  useEffect(() => { load().catch(e => setError(e.message)).finally(() => setLoading(false)); }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/staff/messages", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Message could not be sent.");
      setBody(""); setNotice("Your message has been sent to HR."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "A connection error occurred."); }
    finally { setSending(false); }
  }

  return <section className="staff-messages">
    <div className="heading"><div><p className="kicker">PRIVATE HR COMMUNICATION</p><h2>Messages to HR</h2><p>Send a message or request to HR and follow the conversation here.</p></div><span className={status === "resolved" ? "status resolved" : "status"}>{status === "resolved" ? "Resolved" : "Open conversation"}</span></div>
    {notice && <p className="notice" role="status">{notice}</p>}{error && <p className="error" role="alert">{error}</p>}
    <div className="history">{loading ? <p className="muted">Loading messages…</p> : items.length === 0 ? <p className="muted">You have not sent a message yet. HR replies will appear here.</p> : items.map(m =>
      <article key={m.id} className={m.sender_role === "staff" ? "message mine" : "message"}>
        <div className="meta"><strong>{m.sender_role === "staff" ? "You" : "Malens HR"}</strong><time>{fmt(m.created_at)}</time></div>
        <p>{m.body}</p>
      </article>
    )}</div>
    <form onSubmit={send}><label htmlFor="staff-hr-message">Write to HR</label><textarea id="staff-hr-message" value={body} onChange={e => setBody(e.target.value)} maxLength={5000} placeholder="Type your message, leave request or workplace concern…" required /><div className="compose-foot"><small>{body.length}/5000 characters</small><button disabled={sending || !body.trim()}>{sending ? "Sending…" : "Send to HR"}</button></div></form>
    <style jsx>{`
      .staff-messages{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:25px;margin-top:24px;box-shadow:0 10px 30px #173b6508}.heading{display:flex;justify-content:space-between;gap:14px;align-items:flex-start}.kicker{font-size:10px;letter-spacing:1.8px;font-weight:800;color:#bf3d4a;margin:0 0 8px}.heading h2{font-size:21px;margin:0 0 7px}.heading p:not(.kicker){font-size:12px;color:#718096;line-height:1.6;margin:0}.status{font-size:10px;font-weight:800;padding:7px 10px;border-radius:30px;background:#fff3df;color:#946216;white-space:nowrap}.status.resolved{background:#e9f6ef;color:#18734f}.history{max-height:430px;overflow:auto;margin:22px 0;padding:15px;background:#f7f9fc;border-radius:10px;display:grid;gap:12px}.message{max-width:88%;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px}.message.mine{justify-self:end;background:#edf3fa;border-color:#dce6f1}.meta{display:flex;gap:14px;justify-content:space-between;font-size:10px;color:#36516f}.meta time{color:#8995a4}.message p{font-size:12px;line-height:1.65;color:#42566f;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0}.muted{font-size:11px;color:#8995a4}.staff-messages form label{display:block;font-size:11px;font-weight:800;margin-bottom:8px}.staff-messages textarea{width:100%;min-height:100px;resize:vertical;padding:12px;border:1px solid #d8e0eb;border-radius:8px;font:inherit;font-size:12px;color:#243b57}.compose-foot{display:flex;justify-content:space-between;align-items:center;margin-top:10px}.compose-foot small{font-size:10px;color:#8995a4}.compose-foot button{border:0;border-radius:7px;padding:11px 18px;background:#173b65;color:white;font-size:11px;font-weight:800;cursor:pointer}.compose-foot button:disabled{opacity:.5}.notice,.error{padding:10px 12px;border-radius:6px;font-size:11px}.notice{background:#eaf7f1;color:#18734f}.error{background:#fcecee;color:#a23b46}@media(max-width:620px){.staff-messages{padding:18px}.heading{display:block}.status{display:inline-block;margin-top:12px}.message{max-width:96%}}
    `}</style>
  </section>;
}
