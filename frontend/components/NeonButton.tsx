"use client";
import { motion } from "framer-motion";
import { clsx } from "clsx";

export default function NeonButton({
  children,
  className,
  onClick,
  glow = "blue",
  disabled = false,
  type = "button",
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  glow?: "blue" | "purple" | "pink" | "green" | "yellow";
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) {
  const glowShadow =
    glow === "purple"
      ? "shadow-[0_0_24px_rgba(179,136,255,.35)]"
      : glow === "pink"
      ? "shadow-[0_0_24px_rgba(255,122,198,.35)]"
      : glow === "green"
      ? "shadow-[0_0_24px_rgba(77,255,181,.35)]"
      : glow === "yellow"
      ? "shadow-[0_0_24px_rgba(255,227,106,.35)]"
      : "shadow-neon";

  return (
    <motion.button
      type={type}
      whileTap={{ scale: 0.98 }}
      whileHover={{ y: -1 }}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "relative btn-neon rounded-xl px-4 py-2 border border-white/10",
        glowShadow,
        disabled && "opacity-60 cursor-not-allowed",
        className
      )}
    >
      <span className="relative z-10">{children}</span>
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-xl bg-gradient-to-r from-neon-blue/10 via-neon-purple/10 to-neon-pink/10"
        animate={{ opacity: [0.45, 0.8, 0.45] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.button>
  );
}