"use client";
import { useEffect, useState } from "react";
import { backend } from "@/lib/api";

type Subscriber = {
  id: string;
  email: string;
  status: string;
  created_at: string;
};

export default function Subscribers({ projectId, newsletterId }: { projectId: string; newsletterId: string | null }) {
  const [subs, setSubs] = useState<Subscriber[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await backend(`/api/v1/projects/${projectId}/subscribers`, { method: "GET" as any });
      setSubs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [projectId]);

  const add = async () => {
    await backend(`/api/v1/projects/${projectId}/subscribers`, { body: { email } });
    setEmail("");
    load();
  };

  const send = async () => {
    if (!newsletterId) return;
    setSending(true);
    setResult(null);
    try {
      const res = await backend(`/api/v1/projects/${projectId}/send/${newsletterId}`, { body: {} });
      setResult(`Sent ${res.sent} of ${res.total}`);
    } catch {
      setResult("Send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border rounded p-3 border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">Subscribers</h3>
        <button className="text-sm underline" onClick={load} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
      </div>
      <div className="flex gap-2 mb-3">
        <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2 flex-1" placeholder="email@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
        <button className="px-3 py-2 bg-gray-800 text-white rounded" onClick={add} disabled={!email}>Add</button>
      </div>
      <ul className="space-y-2 max-h-[240px] overflow-auto">
        {subs.map(s => (
          <li key={s.id} className="border border-white/10 p-2 rounded text-sm">
            <div>{s.email}</div>
            <div className="text-xs text-fg-muted">{s.status} • {new Date(s.created_at).toLocaleString()}</div>
          </li>
        ))}
        {subs.length === 0 && <li className="text-sm text-fg-muted">No subscribers yet.</li>}
      </ul>
      <div className="mt-3">
        <button className="px-3 py-2 bg-emerald-600 text-white rounded disabled:opacity-50" onClick={send} disabled={!newsletterId || sending}>
          {sending ? "Sending..." : "Send Latest Newsletter"}
        </button>
        {result && <div className="text-sm mt-2">{result}</div>}
      </div>
    </div>
  );
}