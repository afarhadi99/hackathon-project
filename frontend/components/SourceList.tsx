"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { backend } from "@/lib/api";
import NeonButton from "./NeonButton";

type Source = {
  id: string;
  source_type: string;
  original_location: string;
  status: string;
  created_at: string;
};

const STATUS = ["UPLOADED", "PROCESSING", "PROCESSED", "FAILED"];

export default function SourceList({ projectId, onSelect }: { projectId: string; onSelect: (sourceId: string) => void }) {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await backend(`/api/v1/projects/${projectId}/sources`, { method: "GET" as any });
      setSources(data);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    (window as any).__updateSourceStatus = (sourceId: string, newStatus: string) => {
      setSources((prev) => prev.map((s) => (s.id === sourceId ? { ...s, status: newStatus } : s)));
    };
  }, []);

  const filtered = useMemo(() => {
    let s = sources;
    if (q) s = s.filter((x) => x.original_location.toLowerCase().includes(q.toLowerCase()));
    if (status) s = s.filter((x) => x.status === status);
    return s;
  }, [sources, q, status]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    STATUS.forEach((st) => (c[st] = 0));
    for (const s of sources) c[s.status] = (c[s.status] || 0) + 1;
    return c;
  }, [sources]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <input className="flex-1 bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="Search URLs/filenames…" value={q} onChange={(e)=>setQ(e.target.value)} />
        <select className="bg-transparent border border-white/10 rounded-lg px-3 py-2" value={status} onChange={(e)=>setStatus(e.target.value)}>
          <option value="">All</option>
          {STATUS.map((st) => <option className="bg-bg" key={st} value={st}>{st}</option>)}
        </select>
        <NeonButton onClick={load} glow="blue">{loading ? "Refreshing…" : "Refresh"}</NeonButton>
      </div>
      <div className="text-xs text-fg-muted mb-2">
        {STATUS.map((st, i) => (
          <span key={st} className="mr-3">{st}: <span className="text-fg">{counts[st] || 0}</span>{i < STATUS.length - 1 ? " •" : ""}</span>
        ))}
      </div>
      <ul className="space-y-2 max-h-[360px] overflow-auto">
        {filtered.map((s) => (
          <li key={s.id} className={`border border-white/10 rounded-lg p-2 hover:bg-white/5 cursor-pointer ${s.status === "PROCESSED" ? "shadow-[0_0_12px_rgba(77,255,181,.12)]" : s.status === "PROCESSING" ? "shadow-[0_0_12px_rgba(106,228,255,.12)]" : ""}`} onClick={() => onSelect(s.id)}>
            <div className="flex items-center justify-between">
              <div className="text-sm truncate max-w-[70%]">{s.original_location}</div>
              <div className="text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10">{s.status}</div>
            </div>
            <div className="text-xs text-fg-muted">{s.source_type} • {new Date(s.created_at).toLocaleString()}</div>
          </li>
        ))}
        {filtered.length === 0 && <li className="text-sm text-fg-muted p-4">No sources match.</li>}
      </ul>
    </div>
  );
}