"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Action = { id: string; label: string; run: () => void; hint?: string };

export default function CommandPalette({ actions }: { actions: Action[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 opacity-75 hover:opacity-100">
        <button onClick={() => setOpen(true)} className="glass neon-border px-3 py-2 text-sm" title="Command Palette (⌘K)">⌘K Command</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="glass neon-border w-full max-w-xl mx-auto mt-28 p-3">
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a command..." className="w-full bg-transparent outline-none p-3 border-b border-white/10" />
              <div className="max-h-[50vh] overflow-y-auto">
                {filtered.map((a) => (
                  <button key={a.id} onClick={() => { a.run(); setOpen(false); setQ(""); }} className="w-full text-left px-3 py-2 hover:bg-white/5 rounded-md transition flex items-center justify-between">
                    <span>{a.label}</span>
                    {a.hint && <span className="text-xs text-fg-muted">{a.hint}</span>}
                  </button>
                ))}
                {filtered.length === 0 && <div className="p-3 text-sm text-fg-muted">No matching commands</div>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}