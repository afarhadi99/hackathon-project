"use client";
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Toast = { id: string; title: string; description?: string; variant?: "default" | "success" | "error" };

const ToastCtx = createContext<{ push: (t: Omit<Toast, "id">) => void } | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [{ id, ...t }, ...prev].slice(0, 6));
    setTimeout(() => dismiss(id), 4000);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => { (window as any).__toast = push; }, [push]);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 w-[320px] pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} className={`pointer-events-auto glass neon-border p-3 ${t.variant === "success" ? "shadow-[0_0_24px_rgba(77,255,181,.25)]" : t.variant === "error" ? "shadow-[0_0_24px_rgba(255,122,122,.25)]" : "shadow-neon"}`}>
              <div className="font-medium">{t.title}</div>
              {t.description && <div className="text-sm text-fg-muted">{t.description}</div>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export function toast(t: Omit<Toast, "id">) {
  const fn = (window as any).__toast as (t: Omit<Toast, "id">) => void;
  if (fn) fn(t);
}