import Fastify from "fastify";
import cors from "@fastify/cors";
import { spawnBundle, send, fetchResults } from "./ao.js";
import fs from "node:fs";
import Irys from "@irys/sdk";

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });

const walletPath = process.env.SERVICE_WALLET_JWK || "/wallet.json";
const jwk = JSON.parse(fs.readFileSync(walletPath, "utf8"));

async function getIrys() {
  const url = process.env.IRYS_NODE_URL || "https://node2.irys.xyz";
  const irys = await Irys.init({ url, token: "arweave", key: jwk });
  return irys;
}

const inboxRegistry = new Map<string, { projectId: string; cursor?: string }>();
const schedulerRegistry = new Map<string, { projectId: string }>();
const agentByProject = new Map<string, string>();
const BACKEND_URL = process.env.BACKEND_URL || "http://backend:8000";
const SCHEDULER_INTERVAL_MS = Number(process.env.SCHEDULER_INTERVAL_MS || 600000);

app.get("/health", async (_req, reply) => reply.send({ ok: true }));

app.post("/spawn-bundle", async (req, reply) => {
  const body = req.body as { owner: string; projectName: string; logo?: string };
  const bundle = await spawnBundle(body.owner, body.projectName, body.logo);
  return reply.send(bundle);
});

app.post("/register-inbox", async (req, reply) => {
  const body = req.body as { projectId: string; inboxProcessId: string };
  inboxRegistry.set(body.inboxProcessId, { projectId: body.projectId });
  app.log.info({ inbox: body.inboxProcessId, project: body.projectId }, "Registered inbox");
  return reply.send({ ok: true });
});

app.post("/register-scheduler", async (req, reply) => {
  const body = req.body as { projectId: string; schedulerProcessId: string; agentProcessId: string };
  schedulerRegistry.set(body.schedulerProcessId, { projectId: body.projectId });
  agentByProject.set(body.projectId, body.agentProcessId);
  app.log.info({ scheduler: body.schedulerProcessId, agent: body.agentProcessId, project: body.projectId }, "Registered scheduler");
  return reply.send({ ok: true });
});

app.post("/send", async (req, reply) => {
  const body = req.body as { processId: string; action: string; tags?: Record<string,string>; data?: string };
  const res = await send(body.processId, body.action, body.tags || {}, body.data);
  return reply.send({ ok: true, data: res?.Output?.data || "" });
});

app.post("/upload-file", async (req, reply) => {
  const body = req.body as { name: string; contentType: string; dataBase64: string };
  const data = Buffer.from(body.dataBase64, "base64");
  const irys = await getIrys();
  const tags = [
    { name: "App-Name", value: "Perma-Press" },
    { name: "Content-Type", value: body.contentType || "application/octet-stream" },
    { name: "File-Name", value: body.name || "upload" },
  ];
  const res = await irys.upload(data, { tags });
  return reply.send({ txId: res?.id });
});

app.post("/upload-manifest", async (req, reply) => {
  const body = req.body as { files: Record<string, string> };
  const irys = await getIrys();
  const fileIdMap: Record<string, string> = {};
  for (const [path, content] of Object.entries(body.files)) {
    const ct = path.endsWith(".html")
      ? "text/html"
      : path.endsWith(".css")
      ? "text/css"
      : path.endsWith(".js")
      ? "application/javascript"
      : path.endsWith(".xml")
      ? "application/rss+xml"
      : "text/plain";
    const tags = [
      { name: "App-Name", value: "Perma-Press" },
      { name: "Content-Type", value: ct },
      { name: "Path", value: path },
    ];
    const up = await irys.upload(Buffer.from(content), { tags });
    fileIdMap[path] = up.id;
  }
  const paths: Record<string, { id: string }> = {};
  for (const [p, id] of Object.entries(fileIdMap)) paths[p] = { id };
  const manifest = {
    manifest: "arweave/paths",
    version: "0.1.0",
    index: { path: "index.html" },
    paths,
  };
  const mTags = [
    { name: "Content-Type", value: "application/x.arweave-manifest+json" },
    { name: "App-Name", value: "Perma-Press" },
  ];
  const mtx = await irys.upload(Buffer.from(JSON.stringify(manifest)), { tags: mTags });
  return reply.send({ manifestId: mtx.id });
});

async function pollInboxes() {
  for (const [inboxId, rec] of inboxRegistry.entries()) {
    try {
      const res: any = await fetchResults(inboxId, 50, rec.cursor);
      const newCursor = res?.cursor || res?.Cursor || undefined;
      const outputs = res?.results || res?.Results || [];
      for (const out of outputs) {
        const tags: Record<string, string> = out?.Tags || out?.tags || {};
        const dataStr: string = out?.Data || out?.data || "";
        const action = tags["Action"] || tags["action"] || "";
        if (action === "Inbox-Event") {
          let evt: any = {};
          try { evt = JSON.parse(dataStr); } catch { evt = {}; }
          const payload = {
            project_id: rec.projectId,
            event: evt.Event || "",
            task_id: evt.TaskId || null,
            source_id: evt.SourceId || null,
            status: evt.Status || null,
            data: evt.Data || null
          };
          await fetch(`${BACKEND_URL}/api/v1/agent/callback`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
        }
      }
      if (newCursor) inboxRegistry.set(inboxId, { ...rec, cursor: newCursor });
    } catch (e) {
      app.log.error({ err: e, inboxId }, "Error polling inbox");
    }
  }
}

async function schedulerTick() {
  for (const [_schedulerPid, rec] of schedulerRegistry.entries()) {
    try {
      const agentPid = agentByProject.get(rec.projectId);
      if (agentPid) {
        await send(agentPid, "GenerateNewsletter", { Title: "Scheduled Digest", Subject: "Your Scheduled Digest" });
      }
    } catch (e) {
      app.log.error({ err: e, rec }, "Error sending scheduled GenerateNewsletter");
    }
  }
}

setInterval(pollInboxes, 3000);
setInterval(schedulerTick, SCHEDULER_INTERVAL_MS);

app.listen({ port: 8787, host: "0.0.0.0" });