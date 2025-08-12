"use client";
import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export default function LogoUploader({ onUploaded }: { onUploaded: (url: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const token = localStorage.getItem("token");
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_URL}/api/v1/uploads/logo`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form,
      });
      if (!res.ok) { alert(await res.text()); return; }
      const json = await res.json();
      onUploaded(json.url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button className="px-3 py-2 bg-gray-800 text-white rounded disabled:opacity-50" disabled={!file || busy} onClick={upload}>
        {busy ? "Uploading..." : "Upload Logo"}
      </button>
    </div>
  );
}