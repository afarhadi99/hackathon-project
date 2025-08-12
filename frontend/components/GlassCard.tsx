import { clsx } from "clsx";

export default function GlassCard({ children, className, as: As = "div" }: { children: React.ReactNode; className?: string; as?: any; }) {
  return <As className={clsx("card", className)}>{children}</As>;
}