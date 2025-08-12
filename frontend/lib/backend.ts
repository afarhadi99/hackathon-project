"use server";

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

type FetchOpts = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: any;
  headers?: Record<string, string>;
  tags?: string[];
  revalidate?: number | false;
};

import { authHeadersFromCookies } from "./auth";

export async function apiFetch<T = any>(path: string, opts: FetchOpts = {}): Promise<T> {
  const authHeaders = await authHeadersFromCookies();
  const initHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...(opts.headers || {}),
    ...authHeaders,
  };
  const nextOpt: any = {};
  if (opts.tags) nextOpt.tags = opts.tags;
  if (opts.revalidate !== undefined) nextOpt.revalidate = opts.revalidate;

  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method || "GET",
    headers: initHeaders,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: opts.revalidate === false ? "no-store" : "force-cache",
    ...nextOpt,
  } as any);
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(msg || res.statusText);
  }
  return res.json() as Promise<T>;
}