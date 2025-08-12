"use client";
import { useEffect, useState, useTransition } from "react";
import GlassCard from "@/components/GlassCard";
import UploadClient from "./upload/UploadClient";
import SourceList from "@/components/SourceList";
import ProcessedViewer from "@/components/ProcessedViewer";
import Subscribers from "@/components/Subscribers";
import LogoUploader from "@/components/LogoUploader";
import NeonButton from "@/components/NeonButton";
import BulkURLModal from "@/components/BulkURLModal";
import { toast } from "@/components/Toaster";
import { addUrlAction, generateNewsletterAction, publishNewsletterAction, runScheduleAction, updateArnsAction, updateProjectAction } from "@/lib/actions";

export default function ProjectInteractive({ project, initialSources }: { project: any; initialSources: any[] }) {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<string>("");
  const [newsletterId, setNewsletterId] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(project.permaweb_url || null);
  const [publishing, setPublishing] = useState(false);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [projectName, setProjectName] = useState(project.name || "");
  const [logoUrl, setLogoUrl] = useState(project.logo_url || "");
  const [arnsName, setArnsName] = useState(project.arns_name || "");
  const [templateKey, setTemplateKey] = useState(project.template_key || "dark");
  const [consent, setConsent] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const es = new EventSource(`/api/sse/${project.id}`);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as any;
        if (data.type === "NEWSLETTER_READY") {
          setPreview(data.html);
          toast({ title: "Newsletter ready", description: "Preview updated", variant: "success" });
        } else if (data.type === "TASK_UPDATE" && data.source_id && data.status) {
          if ((window as any).__updateSourceStatus) (window as any).__updateSourceStatus(data.source_id, data.status);
          if (selectedSource === data.source_id && data.status === "COMPLETED") {
            setSelectedSource(null);
            setTimeout(() => setSelectedSource(data.source_id!), 0);
          }
        }
      } catch {}
    };
    es.onerror = () => {};
    return () => es.close();
  }, [project.id, selectedSource]);

  const onSaveProject = async () => {
    const form = new FormData();
    form.append("name", projectName);
    form.append("logo_url", logoUrl);
    form.append("arns_name", arnsName);
    form.append("template_key", templateKey);
    const res = await updateProjectAction(project.id, form);
    if (res?.ok) toast({ title: "Project saved", variant: "success" });
    else toast({ title: "Save failed", description: res?.message, variant: "error" });
  };

  const onAddUrl = async () => {
    if (!consent) { toast({ title: "Consent required", description: "Acknowledge permanence to proceed", variant: "error" }); return; }
    const form = new FormData();
    form.append("url", url);
    const res = await addUrlAction(project.id, form);
    if (res?.ok) { setUrl(""); toast({ title: "URL queued", variant: "success" }); }
    else toast({ title: "Failed to add URL", description: res?.message, variant: "error" });
  };

  const onGenerate = async () => {
    const form = new FormData();
    form.append("title", projectName || "Weekly Digest");
    form.append("subject", "Your Weekly Digest");
    if (logoUrl) form.append("logo_url", logoUrl);
    const res = await generateNewsletterAction(project.id, form);
    if (res?.ok) {
      setPreview(res.preview?.html_content || "");
      setNewsletterId(res.preview?.newsletter_id || null);
      setPublishedUrl(null);
      toast({ title: "Preview generated", variant: "success" });
    } else {
      toast({ title: "Generate failed", description: res?.message, variant: "error" });
    }
  };

  const onPublish = async () => {
    if (!newsletterId) return;
    setPublishing(true);
    const form = new FormData();
    form.append("newsletter_id", newsletterId);
    const res = await publishNewsletterAction(project.id, form);
    setPublishing(false);
    if (res?.ok) {
      setPublishedUrl(res.result?.permaweb_url);
      toast({ title: "Published", description: res.result?.permaweb_url, variant: "success" });
    } else {
      toast({ title: "Publish failed", description: res?.message, variant: "error" });
    }
  };

  const onRunScheduled = async () => {
    startTransition(async () => {
      try {
        await runScheduleAction(project.id);
        toast({ title: "Scheduled generation triggered", variant: "success" });
      } catch (e: any) {
        toast({ title: "Trigger failed", description: e?.message || "Unknown error", variant: "error" });
      }
    });
  };

  const onUpdateArns = async () => {
    startTransition(async () => {
      try {
        await updateArnsAction(project.id);
        toast({ title: "ARNS update requested", variant: "success" });
      } catch (e: any) {
        toast({ title: "ARNS update failed", description: e?.message || "Unknown error", variant: "error" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">Project</h1>
            <p className="text-sm text-fg-muted">Configure identity and publishing options.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
              <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="Name" value={projectName} onChange={(e)=>setProjectName(e.target.value)} />
              <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="ARNS (optional)" value={arnsName} onChange={(e)=>setArnsName(e.target.value)} />
              <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2 sm:col-span-2" placeholder="Logo URL" value={logoUrl} onChange={(e)=>setLogoUrl(e.target.value)} />
              <div className="sm:col-span-2"><LogoUploader onUploaded={(url) => setLogoUrl(url)} /></div>
              <div className="sm:col-span-2">
                <label className="text-xs text-fg-muted mr-2">Theme</label>
                <select className="bg-transparent border border-white/10 rounded-lg px-3 py-2" value={templateKey} onChange={(e)=>setTemplateKey(e.target.value)}>
                  <option className="bg-bg" value="dark">Dark</option>
                  <option className="bg-bg" value="light">Light</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <NeonButton onClick={onSaveProject} glow="blue">{isPending ? "Saving…" : "Save"}</NeonButton>
              <NeonButton glow="purple" onClick={onRunScheduled} disabled={isPending}>{isPending ? "Running…" : "Run Scheduled Now"}</NeonButton>
              <NeonButton glow="pink" onClick={onUpdateArns} disabled={!arnsName || !publishedUrl || isPending}>
                {isPending ? "Updating…" : "Update ARNS"}
              </NeonButton>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <input id="consent" type="checkbox" checked={consent} onChange={(e)=>setConsent(e.target.checked)} />
              <label htmlFor="consent" className="text-sm text-fg-muted">
                I acknowledge all uploads/URLs are permanent on Arweave.
              </label>
            </div>
          </div>
          <div className="space-y-3">
            <div className="text-sm">
              {publishedUrl ? <div>Published: <a className="underline" href={publishedUrl} target="_blank" rel="noreferrer">{publishedUrl}</a></div> : (<div className="text-fg-muted">No site published yet.</div>)}
            </div>
            <div className="flex gap-2">
              <input className="flex-1 bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="https://example.com/article" value={url} onChange={(e)=>setUrl(e.target.value)} />
              <NeonButton onClick={onAddUrl}>Add URL</NeonButton>
              <BulkURLModal projectId={project.id} />
            </div>
            <UploadClient projectId={project.id} consent={consent} />
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 2xl:grid-cols-3 gap-4">
        <GlassCard>
          <h3 className="font-semibold mb-2">Sources</h3>
          <SourceList projectId={project.id} onSelect={setSelectedSource} />
        </GlassCard>

        <GlassCard className="2xl:col-span-1">
          <h3 className="font-semibold mb-2">Newsletter Preview</h3>
          <div className="flex gap-2 mb-2">
            <NeonButton onClick={onGenerate}>Generate Preview</NeonButton>
            <NeonButton glow="green" onClick={onPublish} disabled={!newsletterId || publishing}>
              {publishing ? "Publishing..." : "Publish"}
            </NeonButton>
          </div>
          <div className="border border-white/10 rounded-lg overflow-hidden h-[520px]">
            {preview ? <iframe className="w-full h-full" srcDoc={preview} /> : <div className="p-4 text-sm text-fg-muted">No preview yet.</div>}
          </div>
        </GlassCard>

        <GlassCard>
          <h3 className="font-semibold mb-2">Processed Content</h3>
          <ProcessedViewer sourceId={selectedSource} />
          <div className="mt-6">
            <h3 className="font-semibold mb-2">Subscribers</h3>
            <Subscribers projectId={project.id} newsletterId={newsletterId} />
          </div>
        </GlassCard>
      </div>
    </div>
  );
}