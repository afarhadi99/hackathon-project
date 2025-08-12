import * as Icons from "lucide-react";
export function Icon({ name, className }: { name: keyof typeof Icons; className?: string }) {
  const Lucide = Icons[name] as any;
  return Lucide ? <Lucide className={className} /> : null;
}