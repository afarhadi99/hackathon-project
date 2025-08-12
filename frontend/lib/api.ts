const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

async function doFetch(path: string, opts?: { method?: string; body?: any; headers?: Record<string,string> }) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers: Record<string,string> = { "Content-Type": "application/json", ...(opts?.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { method: opts?.method || "POST", headers, body: opts?.body ? JSON.stringify(opts.body) : undefined });
  return res;
}

export async function backend(path: string, opts?: { method?: string; body?: any; headers?: Record<string,string> }) {
  let res = await doFetch(path, opts);
  if (res.status === 401) {
    const rt = typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;
    if (rt) {
      const rf = await fetch(`${API_URL}/api/v1/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: rt }) });
      if (rf.ok) {
        const data = await rf.json();
        localStorage.setItem("token", data.access_token);
        res = await doFetch(path, opts);
      }
    }
  }
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}