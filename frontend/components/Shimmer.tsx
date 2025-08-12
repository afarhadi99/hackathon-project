export function Shimmer({ className }: { className?: string }) {
  return <div className={`relative overflow-hidden rounded-lg ${className || ""}`}>
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-gradient-pan" />
    <div className="h-full w-full bg-white/5" />
  </div>;
}