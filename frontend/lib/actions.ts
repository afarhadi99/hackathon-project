"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { apiFetch } from "./backend";

export async function createProjectAction(prevState: any, formData: FormData) {
  const name = String(formData.get("name") || "");
  const logo_url = String(formData.get("logo_url") || "");
  if (!name) return { ok: false, message: "Name is required" };
  try {
    await apiFetch("/api/v1/projects", { method: "POST", body: { name, logo_url: logo_url || null } });
    revalidateTag("projects");
    revalidatePath("/projects");
    return { ok: true, message: "Project created!" };
  } catch (e: any) { return { ok: false, message: e.message || "Failed to create" }; }
}

export async function updateProjectAction(projectId: string, formData: FormData) {
  const name = String(formData.get("name") || "");
  const logo_url = String(formData.get("logo_url") || "");
  const arns_name = String(formData.get("arns_name") || "");
  const template_key = String(formData.get("template_key") || "");
  try {
    await apiFetch(`/api/v1/projects/${projectId}`, { method: "PATCH", body: { name: name || undefined, logo_url: logo_url || undefined, arns_name: arns_name || undefined, template_key: template_key || undefined } });
    revalidateTag(`project-${projectId}`);
    revalidatePath(`/projects/${projectId}`);
    return { ok: true };
  } catch (e: any) { return { ok: false, message: e.message || "Update failed" }; }
}

export async function addUrlAction(projectId: string, formData: FormData) {
  const url = String(formData.get("url") || "");
  if (!url) return { ok: false, message: "URL required" };
  try {
    await apiFetch(`/api/v1/projects/${projectId}/sources/url`, { method: "POST", body: { url } });
    revalidateTag(`project-sources-${projectId}`);
    revalidatePath(`/projects/${projectId}`);
    return { ok: true };
  } catch (e: any) { return { ok: false, message: e.message || "Failed to add URL" }; }
}

export async function generateNewsletterAction(projectId: string, formData: FormData) {
  const title = String(formData.get("title") || "");
  const subject = String(formData.get("subject") || "");
  const logo_url = String(formData.get("logo_url") || "");
  try {
    const res = await apiFetch(`/api/v1/projects/${projectId}/generate`, { method: "POST", body: { title, subject, logo_url: logo_url || undefined }, revalidate: false });
    revalidateTag(`project-${projectId}`);
    revalidatePath(`/projects/${projectId}`);
    return { ok: true, preview: res };
  } catch (e: any) { return { ok: false, message: e.message || "Generate failed" }; }
}

export async function publishNewsletterAction(projectId: string, formData: FormData) {
  const newsletter_id = String(formData.get("newsletter_id") || "");
  if (!newsletter_id) return { ok: false, message: "Missing newsletter" };
  try {
    const res = await apiFetch(`/api/v1/projects/${projectId}/publish`, { method: "POST", body: { newsletter_id }, revalidate: false });
    revalidateTag(`project-${projectId}`);
    revalidatePath(`/projects/${projectId}`);
    return { ok: true, result: res };
  } catch (e: any) { return { ok: false, message: e.message || "Publish failed" }; }
}

export async function runScheduleAction(projectId: string) {
  await apiFetch(`/api/v1/projects/${projectId}/schedule/run-now`, { method: "POST", body: {}, revalidate: false });
  revalidateTag(`project-${projectId}`);
  revalidatePath(`/projects/${projectId}`);
}

export async function updateArnsAction(projectId: string) {
  await apiFetch(`/api/v1/projects/${projectId}/update-arns`, { method: "POST", body: {}, revalidate: false });
  revalidateTag(`project-${projectId}`);
  revalidatePath(`/projects/${projectId}`);
}