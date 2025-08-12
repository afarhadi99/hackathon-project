"use client";
import { Icon } from "@/components/Icon";
import CommandPalette from "@/components/CommandPalette";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const actions = useMemo(
    () => [
      { id: "projects", label: "Go to Projects", run: () => router.push("/projects"), hint: "G" },
      { id: "logout", label: "Logout", run: async () => { await fetch("/api/auth/clear", { method: "POST" }); localStorage.clear(); router.push("/(auth)/login"); } },
    ],
    [router]
  );

  return (
    <div className="min-h-[80vh] grid grid-cols-[80px_1fr] gap-4">
      <aside className="sticky top-4 h-[calc(100vh-48px)] glass neon-border p-3 flex flex-col items-center">
        <Link href="/projects" className={`p-2 rounded-lg hover:bg-white/5 ${pathname?.startsWith("/projects") ? "bg-white/10" : ""}`} title="Projects">
          <Icon name="FolderKanban" className="w-6 h-6" />
        </Link>
        <button
          className="mt-auto text-xs text-red-400 hover:text-red-300"
          onClick={async () => { await fetch("/api/auth/clear", { method: "POST" }); localStorage.removeItem("token"); localStorage.removeItem("refresh_token"); location.href = "/(auth)/login"; }}
        >
          Logout
        </button>
      </aside>
      <section>{children}</section>
      <CommandPalette actions={actions} />
    </div>
  );
}