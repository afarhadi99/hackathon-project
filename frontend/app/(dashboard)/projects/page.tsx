"use client";
import { backend as apiFetch } from "@/lib/api";
import Image from "next/image";
import Link from "next/link";
import { createProjectAction } from "@/lib/actions";
import { useFormState } from "react-dom";
import { useRef, useState, useEffect } from "react";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = () => {
    setLoading(true);
    apiFetch("/api/v1/projects", { method: "GET" })
      .then(setProjects)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const [state, formAction] = useFormState(createProjectAction, { ok: true, message: "" });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      loadProjects();
    }
  }, [state]);

  return (
    <div className="space-y-6">
      <form ref={formRef} action={formAction} className="card">
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">Your Projects</h1>
            <p className="text-sm text-fg-muted">Launch autonomous agents that curate, generate, and publish forever.</p>
          </div>
          <div className="flex gap-2">
            <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="Project name" name="name" required />
            <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="Logo URL (optional)" name="logo_url" />
            <button className="btn-neon" type="submit">Create</button>
          </div>
        </div>
        {state.message && (
          <div className={`mt-2 text-sm ${state.ok ? "text-green-400" : "text-red-400"}`}>
            {state.message}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading && <div className="card p-8 text-center text-fg-muted">Loading projects...</div>}
        {!loading && projects.map((p) => (
          <Link key={p.id} href={`/projects/${p.id}`} className="card p-5 hover:shadow-neon block">
            <div className="flex items-center gap-3">
              {p.logo_url ? (
                <div className="relative h-10 w-10">
                  <Image src={p.logo_url} alt={p.name} fill className="rounded-lg object-cover border border-white/10" />
                </div>
              ) : (
                <div className="h-10 w-10 rounded-lg bg-white/5 border border-white/10" />
              )}
              <div className="flex-1">
                <div className="font-medium">{p.name}</div>
                <div className="text-xs text-fg-muted truncate">{p.ao_agent_process_id}</div>
              </div>
            </div>
            <div className="mt-3 text-xs text-fg-muted">
              {p.permaweb_url ? <span>Site: <span className="text-neon-blue">{p.permaweb_url}</span></span> : <span>No published site yet</span>}
            </div>
          </Link>
        ))}
        {!loading && projects.length === 0 && <div className="card p-8 text-center text-fg-muted">No projects yet. Create one above.</div>}
      </div>
    </div>
  );
}