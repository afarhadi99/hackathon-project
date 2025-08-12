"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

export default function FuturisticShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="relative min-h-screen">
      <div className="noise" />
      <header className="sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <motion.div className="h-8 w-8 rounded-lg bg-gradient-to-br from-neon-blue/40 to-neon-purple/40 border border-white/10" animate={{ rotate: [0, 3, -3, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
            <span className="font-semibold tracking-widest">Perma‑Press</span>
          </Link>
          <nav className="glass neon-border px-2 py-1 rounded-lg text-sm hidden md:flex">
            <Link href="/projects" className={`px-3 py-1 rounded-md ${pathname?.startsWith("/projects") ? "bg-white/10" : "hover:bg-white/5"}`}>Projects</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-7xl px-4 py-8 text-sm text-fg-muted">Built on AO + Arweave • Autonomous Agents • Permanent Web</footer>
    </div>
  );
}