"use client";
import Link from "next/link";
import NeonButton from "@/components/NeonButton";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="relative py-24">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          className="absolute -top-24 -left-24 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle at center, rgba(106,228,255,0.2), transparent 60%)" }}
          animate={{ x: [0, 20, 0], y: [0, 10, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-12 right-12 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle at center, rgba(179,136,255,0.18), transparent 60%)" }}
          animate={{ x: [0, -16, 0], y: [0, -12, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div className="max-w-5xl mx-auto text-center space-y-6">
        <h1 className="text-4xl md:text-6xl font-semibold leading-tight">
          Autonomous Newsletters <span className="text-neon-blue">on the Permaweb</span>
        </h1>
        <p className="text-fg-muted text-lg md:text-xl">
          Drop content. Your AO agent reads, synthesizes, curates, and publishes to Arweave forever — in your style.
        </p>
        <div className="flex items-center gap-3 justify-center">
          <Link href="/(auth)/login">
            <NeonButton glow="green">Connect Wallet</NeonButton>
          </Link>
          <Link href="/projects">
            <NeonButton glow="purple">Go to Dashboard</NeonButton>
          </Link>
        </div>
        <div className="text-xs text-fg-muted">Built with AO • APUS • RANDAO • AR.IO</div>
      </div>
    </div>
  );
}