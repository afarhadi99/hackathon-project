"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import NeonButton from "./NeonButton";
import { backend } from "@/lib/api";

export default function BulkURLModal({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any[] | null>(null);

  const submit = async () => {
    const urls = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (urls.length === 0) return;
    setBusy(true);
    try {
      const data = await backend(`/api/v1/projects/${projectId}/sources/urls/bulk`, { body: { urls } });
      setResult(data.results || []);
      (window as any).__toast?.({ title: "Bulk import queued", description: `${data.results?.length || 0} URLs processed`, variant: "success" });
    } catch (e: any) {
      (window as any).__toast?.({ title: "Bulk import failed", description: e?.message || "Unknown error", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <NeonButton glow="pink" onClick={() => setOpen(true)}>Bulk URLs</NeonButton>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass neon-border w-full max-w-2xl mx-auto mt-24 p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Bulk URL Import</h3>
                <button className="text-fg-muted hover:text-fg" onClick={() => setOpen(false)}>Close</button>
              </div>
              <textarea
                rows={10}
                className="w-full bg-transparent border border-white/10 rounded-lg p-3"
                placeholder="Paste multiple URLs (one per line)…"
                value={text} onChange={(e) => setText(e.target.value)}
              />
              <div className="flex items-center gap-2 mt-3">
                <NeonButton glow="purple" onClick={submit} disabled={busy}>{busy ? "Submitting…" : "Submit"}</NeonButton>
                <span className="text-xs text-fg-muted">Each valid URL will be queued for processing.</span>
              </div>
              {result && (
                <div className="mt-4 max-h-56 overflow-y-auto border border-white/10 rounded-lg p-2">
                  {result.map((r, i) => (
                    <div key={i} className="text-sm">
                      <span className="text-fg-muted">{r.url}</span> — <span className={r.status === "ERROR" ? "text-red-400" : "text-neon-blue"}>{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}