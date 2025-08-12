"use client";
import { useEffect, useState } from "react";
import { backend } from "@/lib/api";

type Processed = {
  id: string;
  source_id: string;
  content_type: string;
  data: string;
  created_at: string;
};

export default function ProcessedViewer({ sourceId }: { sourceId: string | null }) {
  const [items, setItems] = useState<Processed[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!sourceId) return;
      setLoading(true);
      try {
        const data = await backend(`/api/v1/projects/sources/${sourceId}/processed`, { method: "GET" as any });
        setItems(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sourceId]);

  if (!sourceId) {
    return <div className="text-sm text-fg-muted">Select a source to view processed content.</div>;
  }

  return (
    <div>
      {loading && <div className="text-sm text-fg-muted">Loading…</div>}
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.id} className="border border-white/10 rounded p-2">
            <div className="text-xs text-fg-muted">{it.content_type} • {new Date(it.created_at).toLocaleString()}</div>
            <pre className="whitespace-pre-wrap text-sm">{it.data}</pre>
          </li>
        ))}
        {items.length === 0 && !loading && <li className="text-sm text-fg-muted">No processed content yet.</li>}
      </ul>
    </div>
  );
}