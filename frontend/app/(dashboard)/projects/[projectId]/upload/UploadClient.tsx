"use client";
import { useState } from "react";
const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export default function UploadClient({ projectId, consent=true }: { projectId: string; consent?: boolean }) {
  const [file, setFile] = useState<File | null>(null);

  const upload = async () => {
    if (!consent) { alert("Please acknowledge permanence before uploading."); return; }
    if (!file) return;
    const token = localStorage.getItem("token");
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_URL}/api/v1/projects/${projectId}/sources/file`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) { alert(await res.text()); return; }
    alert("File queued for processing");
  };

  return (
    <div className="flex items-center gap-2">
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button className="px-3 py-2 bg-gray-800 text-white rounded disabled:opacity-50" onClick={upload} disabled={!consent}>Upload</button>
    </div>
  );
}