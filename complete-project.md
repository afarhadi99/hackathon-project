AI Tutor Dev:
Project structure:
- docker-compose.yml
- Makefile
- README.md
- .github/
  - workflows/
    - ci.yml
- ao-bridge/
  - Dockerfile
  - package.json
  - tsconfig.json
  - src/
    - ao.ts
    - index.ts
- agent/
  - perma_press_agent.lua
  - inbox.lua
  - scheduler.lua
- backend/
  - Dockerfile
  - requirements.txt
  - alembic.ini
  - .env.example
  - alembic/
    - env.py
    - versions/
      - 0001_init.py
      - 0002_add_inbox_to_project.py
      - 0003_subscribers_sends.py
      - 0004_add_scheduler_pid.py
      - 0005_dedupe_sources.py
      - 0006_project_template_key.py
  - app/
    - main.py
    - api/
      - health.py
      - metrics.py
      - v1/
        - routers.py
        - endpoints/
          - auth.py
          - callbacks.py
          - events.py
          - newsletters.py
          - projects.py
          - sources.py
          - subscribers.py
          - tasks.py
          - uploads.py
    - core/
      - config.py
      - security.py
    - db/
      - base.py
      - session.py
      - models/
        - __init__.py
        - agent_task.py
        - newsletter.py
        - newsletter_send.py
        - processed_content.py
        - project.py
        - source.py
        - subscriber.py
        - user.py
    - schemas/
      - auth.py
      - bulk.py
      - newsletter.py
      - processed.py
      - project.py
      - source.py
      - subscriber.py
      - task.py
      - user.py
    - services/
      - ao_service.py
      - email_service.py
      - events.py
      - publish_service.py
      - storage_service.py
      - unsubscribe_tokens.py
    - tests/
      - conftest.py
      - test_auth.py
      - test_projects.py
      - test_unsubscribe.py
- frontend/
  - Dockerfile
  - package.json
  - postcss.config.mjs
  - tailwind.config.ts
  - tsconfig.json
  - next.config.mjs
  - .env.example
  - app/
    - globals.css
    - layout.tsx
    - page.tsx
    - api/
      - auth/
        - clear/
          - route.ts
        - set/
          - route.ts
      - sse/
        - [projectId]/
          - route.ts
    - (auth)/
      - layout.tsx
      - login/
        - page.tsx
    - (dashboard)/
      - layout.tsx
      - projects/
        - page.tsx
        - [projectId]/
          - loading.tsx
          - page.tsx
          - project-interactive.tsx
          - upload/
            - UploadClient.tsx
  - components/
    - BulkURLModal.tsx
    - CommandPalette.tsx
    - FuturisticShell.tsx
    - GlassCard.tsx
    - Icon.tsx
    - LogoUploader.tsx
    - NeonButton.tsx
    - ProcessedViewer.tsx
    - SectionHeader.tsx
    - Shimmer.tsx
    - SourceList.tsx
    - Subscribers.tsx
    - Toaster.tsx
  - lib/
    - actions.ts
    - api.ts
    - arconnect.ts
    - auth.ts
    - backend.ts

Code for each file follows.

```yaml
# docker-compose.yml
version: "3.9"
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    env_file:
      - ./frontend/.env.example
    environment:
      - NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    env_file:
      - ./backend/.env.example
    environment:
      - DATABASE_URL=postgresql+psycopg://postgres:postgres@db:5432/permapress
      - AO_BRIDGE_URL=http://ao-bridge:8787
      - IRYS_NODE_URL=https://node2.irys.xyz
      - ARWEAVE_GATEWAY=https://arweave.net
      - AO_APUS_PROCESS_ID=${AO_APUS_PROCESS_ID}
      - AO_RANDAO_PROCESS_ID=${AO_RANDAO_PROCESS_ID}
      - AO_ORBIT_PROCESS_ID=${AO_ORBIT_PROCESS_ID}
      - FRONTEND_ORIGINS=http://localhost:3000
    depends_on:
      - db
      - ao-bridge

  ao-bridge:
    build: ./ao-bridge
    ports:
      - "8787:8787"
    environment:
      - AOCONNECT_GATEWAY=https://ao-mainnet.arweave.net
      - AOCONNECT_MU=fcoN_xJeisVsPXA-trzVAuIiqO3ydLQxM-L4XbrQKzY
      - SERVICE_WALLET_JWK=/wallet.json
      - AGENT_MODULE_TX=aos
      - AGENT_SCRIPT_PATH=/agent.lua
      - INBOX_SCRIPT_PATH=/inbox.lua
      - SCHEDULER_PATH=/scheduler.lua
      - IRYS_NODE_URL=https://node2.irys.xyz
      - SCHEDULER_INTERVAL_MS=600000
      - BACKEND_URL=http://backend:8000
    volumes:
      - ./ao-bridge/wallet.example.json:/wallet.json:ro
      - ./agent/perma_press_agent.lua:/agent.lua:ro
      - ./agent/inbox.lua:/inbox.lua:ro
      - ./agent/scheduler.lua:/scheduler.lua:ro
    depends_on:
      - backend

  db:
    image: postgres:15
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: permapress
    ports:
      - "5432:5432"
    volumes:
      - db_data:/var/lib/postgresql/data

volumes:
  db_data: {}
```

```makefile
# Makefile
.PHONY: up down logs backend-migrate fmt

up:
	docker-compose up --build

down:
	docker-compose down -v

logs:
	docker-compose logs -f

backend-migrate:
	docker-compose exec backend alembic upgrade head

fmt:
	npx prettier --write "**/*.{ts,tsx,js,css,md,json,yml,yaml}"
```

```md
# README.md
# Perma-Press

Autonomous permaweb-native newsletter builder powered by AO agents, APUS (AI), RANDAO (randomness), 0rbit (web fetch), and Arweave/Irys (permanent hosting). No mocks — configure real AO process IDs to run end-to-end.

## Quickstart

Prereqs:
- Docker + Docker Compose
- ArConnect in your browser
- Arweave wallet JWK (for ao-bridge uploads), funded sufficiently
- Real AO process IDs:
  - APUS AO Process ID
  - RANDAO AO Process ID
  - 0rbit AO Process ID

Setup:
- cp backend/.env.example backend/.env
- cp frontend/.env.example frontend/.env
- Set in backend/.env:
  - AO_APUS_PROCESS_ID=YOUR_APUS_AO_PROCESS_ID
  - AO_RANDAO_PROCESS_ID=YOUR_RANDAO_AO_PROCESS_ID
  - AO_ORBIT_PROCESS_ID=YOUR_ORBIT_AO_PROCESS_ID
- Mount your wallet to ao-bridge as ./ao-bridge/wallet.example.json (or path of your key file)

Run:
- docker-compose up --build
- open http://localhost:3000
- connect wallet via ArConnect
- create project, add URLs/files, generate preview, publish (Irys)

## Architecture
- frontend: Next.js 15, React 19 (App Router, Server Components, Server Actions), Tailwind, framer-motion
- backend: FastAPI, SQLAlchemy/Alembic, Neon-ready Postgres, SSE for events
- ao-bridge: Node, @permaweb/aoconnect, Irys SDK, spawns AO processes (agent/inbox/scheduler), proxies uploads and polls inbox for callbacks
- agent: Lua AO agent (AOS 2), message-driven, APUS/0rbit/RANDAO integrated

## Security/Hardening
- HttpOnly cookie auth for SSR, refresh tokens
- CORS restricted to FRONTEND_ORIGINS
- Simple rate limiter + request size limits
- Permanence consent on uploads/URL adds

## Health
- Backend: GET /api/health
- Metrics: GET /api/metrics
- Bridge: GET /health
```

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [ main ]
  pull_request:

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - name: Install backend deps
        run: |
          cd backend
          python -m pip install --upgrade pip
          pip install -r requirements.txt
          pip install pytest anyio httpx
      - name: Run tests
        env:
          DATABASE_URL: sqlite+aiosqlite:///./test.db
        run: |
          cd backend
          pytest -q

  docker-build:
    runs-on: ubuntu-latest
    needs: backend-tests
    steps:
      - uses: actions/checkout@v4
      - name: Build backend image
        run: docker build -t permapress-backend:ci ./backend
      - name: Build frontend image
        run: docker build -t permapress-frontend:ci ./frontend
      - name: Build ao-bridge image
        run: docker build -t permapress-ao-bridge:ci ./ao-bridge
```

```dockerfile
# ao-bridge/Dockerfile
FROM node:20-alpine as deps
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* .npmrc* ./
RUN npm ci || yarn || pnpm i

FROM node:20-alpine as runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY src ./src
EXPOSE 8787
ENV NODE_OPTIONS=--enable-source-maps
CMD ["node", "--loader", "tsx", "src/index.ts"]
```

```json
// ao-bridge/package.json
{
  "name": "ao-bridge",
  "version": "1.0.0",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "start": "node --enable-source-maps dist/index.js",
    "build": "tsup src/index.ts --format esm --dts --minify --sourcemap --out-dir dist"
  },
  "dependencies": {
    "@permaweb/aoconnect": "0.0.47",
    "@fastify/cors": "^9.0.1",
    "arweave": "^1.14.4",
    "fastify": "^4.27.2",
    "irys": "^0.2.0",
    "tslib": "^2.6.3"
  },
  "devDependencies": {
    "tsup": "^8.0.2",
    "tsx": "^4.16.2",
    "typescript": "^5.4.5"
  }
}
```

```json
// ao-bridge/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "outDir": "dist"
  },
  "include": ["src"]
}
```

```ts
// ao-bridge/src/ao.ts
import { connect } from "@permaweb/aoconnect";
import fs from "node:fs";

const gateway = process.env.AOCONNECT_GATEWAY || "https://ao-mainnet.arweave.net";
const mu = process.env.AOCONNECT_MU || "";
const jwkPath = process.env.SERVICE_WALLET_JWK || "/wallet.json";
const agentModule = process.env.AGENT_MODULE_TX || "aos";
const agentScriptPath = process.env.AGENT_SCRIPT_PATH || "/agent.lua";
const inboxScriptPath = process.env.INBOX_SCRIPT_PATH || "/inbox.lua";
const schedulerPath = process.env.SCHEDULER_PATH || "/scheduler.lua";

const jwk = JSON.parse(fs.readFileSync(jwkPath, "utf8"));
const agentScript = fs.readFileSync(agentScriptPath, "utf8");
const inboxScript = fs.readFileSync(inboxScriptPath, "utf8");
const schedulerScript = fs.existsSync(schedulerPath) ? fs.readFileSync(schedulerPath, "utf8") : "";

const { spawn, message, results } = connect({ MU_URL: mu, GATEWAY_URL: gateway, wallet: jwk });

function spawnTags(extra?: Record<string, string>) {
  return {
    "App-Name": "Perma-Press",
    "On-Boot": "Data",
    ...(mu ? { Authority: mu } : {}),
    ...(extra || {}),
  };
}

export async function spawnBundle(owner: string, name: string, logo?: string) {
  const inbox = await spawn({
    module: agentModule,
    tags: spawnTags({ "Action": "Spawn-Inbox", Owner: owner }),
    data: inboxScript
  });
  const agent = await spawn({
    module: agentModule,
    tags: spawnTags({ "Action": "Spawn-Agent", Owner: owner, Name: name, Logo: logo || "" }),
    data: agentScript
  });
  let schedulerId: string | undefined;
  if (schedulerScript) {
    const sch = await spawn({
      module: agentModule,
      tags: spawnTags({ "Action": "Spawn-Scheduler", Owner: owner, Agent: agent.process }),
      data: schedulerScript
    });
    schedulerId = sch.process;
  }
  return {
    agentProcessId: agent.process,
    inboxProcessId: inbox.process,
    schedulerProcessId: schedulerId
  };
}

export async function send(processId: string, action: string, tags: Record<string, string>, data?: string) {
  const res = await message({ process: processId, tags: { Action: action, ...tags }, data: data || "" });
  return res;
}

export async function fetchResults(processId: string, limit = 50, cursor?: string) {
  return await results({ process: processId, limit, cursor });
}
```

```ts
// ao-bridge/src/index.ts
import Fastify from "fastify";
import cors from "@fastify/cors";
import { spawnBundle, send, fetchResults } from "./ao.js";
import fs from "node:fs";
import Irys from "irys";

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
```

```lua
-- agent/perma_press_agent.lua
-- Assignment check to guard untrusted assignments
Handlers.prepend("Assignment-Check", function (msg)
  return ao.isAssignment(msg) and not ao.isAssignable(msg)
end, function (msg)
  Send({Target = msg.From, Data = "Assignment is not trusted by this process!"})
  print('Assignment is not trusted! From: ' .. (msg.From or '?') .. ' - Owner: ' .. (msg.Owner or '?'))
end)

Owner = Owner or nil
ProjectConfig = ProjectConfig or {
  Name = "",
  Logo = "",
  Apus = "APUS_MAIN_PROCESS_ID",
  Randao = "RANDAO_PROCESS_ID",
  Orbit = "ORBIT_PROCESS_ID",
  Inbox = nil
}
SourcesQueue = SourcesQueue or {}
ProcessedContent = ProcessedContent or {}
RandaoState = RandaoState or nil

local json = require("json")

local function isOwner(msg) return Owner and msg.From == Owner end

local function inbox_emit(event, payload)
  if not ProjectConfig.Inbox then return end
  local tags = { Action = "Inbox-Event", Event = event }
  if payload.TaskId then tags.TaskId = payload.TaskId end
  if payload.SourceId then tags.SourceId = payload.SourceId end
  if payload.Status then tags.Status = payload.Status end
  ao.send({ Target = ProjectConfig.Inbox, Tags = tags, Data = payload.Data or "" })
end

Handlers.add("InitializeProject", "Init", function (msg)
  if not Owner then
    Owner = msg.From
    ProjectConfig.Name = msg.Tags.Name or "Perma-Press"
    ProjectConfig.Logo = msg.Tags.Logo or ""
    if msg.Tags.Apus and msg.Tags.Apus ~= "" then ProjectConfig.Apus = msg.Tags.Apus end
    if msg.Tags.Randao and msg.Tags.Randao ~= "" then ProjectConfig.Randao = msg.Tags.Randao end
    if msg.Tags.Orbit and msg.Tags.Orbit ~= "" then ProjectConfig.Orbit = msg.Tags.Orbit end
    if msg.Tags.Inbox and msg.Tags.Inbox ~= "" then ProjectConfig.Inbox = msg.Tags.Inbox end
  end
  msg.reply({ Data = "Initialized" })
end)

Handlers.add("ProcessSource", "ProcessSource", function (msg)
  if not isOwner(msg) then msg.reply({ Data = "Unauthorized" }); return end
  local txId = msg.Tags.SourceTX
  local sType = msg.Tags.SourceType or "UNKNOWN"
  local sId = msg.Tags.SourceId or ""
  local taskId = msg.Tags.TaskId or ""
  SourcesQueue[#SourcesQueue + 1] = { txId = txId, type = sType, sourceId = sId, taskId = taskId, status = "Pending" }
  inbox_emit("TASK_UPDATE", { TaskId = taskId, SourceId = sId, Status = "PENDING" })
  ao.send({ Target = ao.id, Action = "ProcessNextInQueue" })
  msg.reply({ Data = "Queued" })
end)

local function apus_request(task, inputTx, meta)
  ao.send({
    Target = ProjectConfig.Apus,
    Action = "InferenceRequest",
    Task = task,
    InputDataTX = inputTx,
    Meta = json.encode(meta or {})
  })
end

Handlers.add("ProcessNextInQueue", "ProcessNextInQueue", function (_)
  for _, item in ipairs(SourcesQueue) do
    if item.status == "Pending" then
      item.status = "Processing"
      inbox_emit("TASK_UPDATE", { TaskId = item.taskId, SourceId = item.sourceId, Status = "IN_PROGRESS" })
      if item.type == "URL" then
        ao.send({ Target = ProjectConfig.Orbit, Action = "Fetch", Url = item.txId, SourceId = item.sourceId })
      else
        Assign({ Processes = { ao.id }, Message = item.txId })
      end
      return
    end
  end
end)

ao.addAssignable("allowAssigned", function (m) return ao.isAssignment(m) end)

Handlers.add("OnAssigned", function (msg)
  if not ao.isAssignment(msg) then return 0 end
  local ct = (msg.Tags and msg.Tags["Content-Type"]) or ""
  local sourceId, taskId = "", ""
  for _, it in ipairs(SourcesQueue) do
    if it.txId == msg.Id then sourceId = it.sourceId; taskId = it.taskId break end
  end

  if ct:find("application/pdf") then
    apus_request("extract-and-summarize-pdf", msg.Id, { sourceId = sourceId, taskId = taskId, lang = "en" })
  elseif ct:find("application/vnd.openxmlformats%-officedocument%.wordprocessingml%.document") then
    apus_request("extract-and-summarize-docx", msg.Id, { sourceId = sourceId, taskId = taskId, lang = "en" })
  elseif ct:find("application/zip") or ct:find("application/x%-zip%-compressed") then
    apus_request("unzip-extract-summarize", msg.Id, { sourceId = sourceId, taskId = taskId, lang = "en" })
  elseif ct:find("^text/") or ct == "application/json" or ct == "application/xml" or ct == "text/markdown" then
    apus_request("summarize-text", msg.Id, { sourceId = sourceId, taskId = taskId, lang = "en" })
  elseif ct:find("^video/") or ct:find("^audio/") then
    apus_request("transcribe-and-summarize-av", msg.Id, { sourceId = sourceId, taskId = taskId, lang = "en" })
  else
    apus_request("summarize-binary-generic", msg.Id, { sourceId = sourceId, taskId = taskId, lang = "en" })
  end
  return "break"
end)

Handlers.add("OrbitResult", function (msg)
  if msg.From == ProjectConfig.Orbit and msg.Action == "Fetched" then
    local textTx = msg.Tags and msg.Tags["Arweave-TX"]
    local sourceId = msg.Tags and msg.Tags["SourceId"]
    local taskId
    for _, it in ipairs(SourcesQueue) do if it.sourceId == sourceId then taskId = it.taskId break end end
    if textTx then
      apus_request("summarize-text", textTx, { sourceId = sourceId, taskId = taskId, lang = "en" })
    end
  end
end)

Handlers.add("ApusResult", function (msg)
  if msg.From == ProjectConfig.Apus and msg.Action == "InferenceResult" then
    local meta = {}
    if msg.Tags and msg.Tags.Meta then pcall(function() meta = json.decode(msg.Tags.Meta) end) end
    local sourceId = meta.sourceId or ""
    local taskId = meta.taskId or ""
    ProcessedContent[sourceId] = { type = "SUMMARY", text = msg.Data or "" }
    for _, it in ipairs(SourcesQueue) do if it.sourceId == sourceId then it.status = "Processed" end end
    inbox_emit("TASK_UPDATE", { TaskId = taskId, SourceId = sourceId, Status = "COMPLETED", Data = msg.Data or "" })
    ao.send({ Target = ao.id, Action = "ProcessNextInQueue" })
  end
end)

local function build_html(title, logo, items, slots)
  local body = "<html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'/>"
    .. "<title>"..title.."</title>"
    .. "<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:720px;margin:24px auto;padding:12px}header{display:flex;gap:12px;align-items:center}article{padding:12px 0;border-top:1px solid #eee}h1{font-size:24px}h3{margin:0 0 8px 0}</style>"
    .. "</head><body>"
  if logo ~= "" then
    body = body .. "<header><img src='"..logo.."' alt='logo' style='height:48px'/><h1>"..title.."</h1></header>"
  else
    body = body .. "<header><h1>"..title.."</h1></header>"
  end
  for i=1,math.min(#items, slots) do
    local it = items[i]
    body = body .. "<article><h3>Story "..i.."</h3><p>"..it.text.."</p></article>"
  end
  body = body .. "</body></html>"
  return body
end

Handlers.add("GenerateNewsletter", "GenerateNewsletter", function (msg)
  if not isOwner(msg) then msg.reply({ Data = "Unauthorized" }); return end
  local title = msg.Tags.Title or (ProjectConfig.Name .. " — Issue")
  local logo = msg.Tags.Logo or ProjectConfig.Logo or ""
  local items = {}
  for sid, obj in pairs(ProcessedContent) do items[#items + 1] = { id = sid, text = obj.text } end
  local slots = 5
  if #items > slots then
    RandaoState = { items = items, slots = slots, title = title, logo = logo }
    ao.send({ Target = ProjectConfig.Randao, Action = "request-random" })
    msg.reply({ Data = "Random requested; re-run GenerateNewsletter shortly." })
    return
  end
  msg.reply({ Data = build_html(title, logo, items, slots) })
end)

Handlers.add("RandaoResult", function (msg)
  if msg.From == ProjectConfig.Randao and (msg.Action == "random" or msg.Action == "random-result") and RandaoState then
    local seed = tonumber(msg.Data) or 42
    local items = RandaoState.items
    local n = #items
    for i = n, 2, -1 do
      seed = (1103515245 * seed + 12345) % 2147483648
      local j = (seed % i) + 1
      items[i], items[j] = items[j], items[i]
    end
    local html = build_html(RandaoState.title, RandaoState.logo, items, RandaoState.slots)
    RandaoState = nil
    inbox_emit("NEWSLETTER_READY", { Data = html })
    ao.send({ Target = Owner, Action = "Newsletter-Ready", Data = html })
  end
end)
```

```lua
-- agent/inbox.lua
local json = require("json")

Handlers.add("Any", function (msg) return "continue" end, function (msg)
  local event = {
    From = msg.From,
    Action = msg.Action or (msg.Tags and msg.Tags.Action) or "",
    Event = (msg.Tags and msg.Tags.Event) or "",
    TaskId = (msg.Tags and msg.Tags.TaskId) or "",
    SourceId = (msg.Tags and msg.Tags.SourceId) or "",
    Status = (msg.Tags and msg.Tags.Status) or "",
    Data = msg.Data or ""
  }
  msg.reply({ Action = "Inbox-Event", Data = json.encode(event) })
end)
```

```lua
-- agent/scheduler.lua
Agent = Agent or nil
Owner = Owner or nil

local function getTag(name)
  if ao and ao.env and ao.env.Process and ao.env.Process.Tags then
    return ao.env.Process.Tags[name]
  end
  return nil
end

if not Agent then Agent = getTag("Agent") end
if not Owner then Owner = getTag("Owner") end

Handlers.add("InitScheduler", "InitScheduler", function (msg)
  if not Owner then Owner = msg.From end
  if msg.Tags.Agent and msg.Tags.Agent ~= "" then Agent = msg.Tags.Agent end
  msg.reply({ Data = "Scheduler initialized" })
end)

Handlers.add("CronTick", "Cron", function (_)
  if Agent then
    ao.send({ Target = Agent, Action = "GenerateNewsletter", Title = "Scheduled Digest", Subject = "Your Scheduled Digest" })
  end
end)

Handlers.add("Tick", "Tick", function (_)
  if Agent then
    ao.send({ Target = Agent, Action = "GenerateNewsletter", Title = "Scheduled Digest", Subject = "Your Scheduled Digest" })
  end
end)
```

```dockerfile
# backend/Dockerfile
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app
RUN apt-get update && apt-get install -y build-essential && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY alembic.ini ./
COPY alembic ./alembic

EXPOSE 8000

CMD alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000
```

```txt
# backend/requirements.txt
fastapi==0.111.0
uvicorn[standard]==0.30.0
pydantic==2.8.2
pydantic-settings==2.4.0
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
psycopg[binary,pool]==3.2.1
SQLAlchemy==2.0.32
alembic==1.13.2
httpx==0.27.0
arweave-python-client==1.0.3
python-multipart==0.0.9
anyio==4.4.0
```

```ini
# backend/alembic.ini
[alembic]
script_location = alembic
sqlalchemy.url = postgresql+psycopg://postgres:postgres@db:5432/permapress

[loggers]
keys = root,sqlalchemy,alembic

[handlers]
keys = console

[formatters]
keys = generic

[logger_root]
level = WARN
handlers = console

[logger_sqlalchemy]
level = WARN
handlers =
qualname = sqlalchemy.engine

[logger_alembic]
level = INFO
handlers =
qualname = alembic

[handler_console]
class = StreamHandler
args = (sys.stderr,)
level = NOTSET
formatter = generic

[formatter_generic]
format = %(levelname)-5.5s [%(name)s] %(message)s
```

```env
# backend/.env.example
PROJECT_NAME=Perma-Press API
API_V1_PREFIX=/api/v1
SECRET_KEY=dev-secret-change
REFRESH_SECRET=dev-refresh-change
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_MINUTES=10080

DATABASE_URL=postgresql+psycopg://postgres:postgres@db:5432/permapress

AO_BRIDGE_URL=http://ao-bridge:8787
# REQUIRED: set real AO process IDs for APUS, RANDAO, and 0rbit
AO_APUS_PROCESS_ID=YOUR_APUS_AO_PROCESS_ID
AO_RANDAO_PROCESS_ID=YOUR_RANDAO_AO_PROCESS_ID
AO_ORBIT_PROCESS_ID=YOUR_ORBIT_AO_PROCESS_ID

ARWEAVE_GATEWAY=https://arweave.net
IRYS_NODE_URL=https://node2.irys.xyz

FRONTEND_ORIGINS=http://localhost:3000
MAX_UPLOAD_BYTES=52428800
ALLOWED_UPLOAD_CONTENT_TYPES=application/pdf,text/plain,text/markdown,application/zip,application/x-zip-compressed,video/mp4,audio/mpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document

BACKEND_PUBLIC_BASE_URL=http://localhost:8000

RESEND_API_KEY=
```

```python
# backend/alembic/env.py
from logging.config import fileConfig
from sqlalchemy import create_engine, pool
from alembic import context
import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

from app.db.base import Base  # noqa
from app.db.models.user import User  # noqa
from app.db.models.project import Project  # noqa
from app.db.models.source import Source  # noqa
from app.db.models.processed_content import ProcessedContent  # noqa
from app.db.models.newsletter import Newsletter  # noqa
from app.db.models.agent_task import AgentTask  # noqa
from app.db.models.subscriber import Subscriber  # noqa
from app.db.models.newsletter_send import NewsletterSend  # noqa

target_metadata = Base.metadata

def run_migrations_offline():
    url = os.getenv("DATABASE_URL", config.get_main_option("sqlalchemy.url"))
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online():
    url = os.getenv("DATABASE_URL", config.get_main_option("sqlalchemy.url"))
    connectable = create_engine(url, poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

```python
# backend/alembic/versions/0001_init.py
"""init schema

Revision ID: 0001_init
Revises:
Create Date: 2025-08-12 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0001_init'
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto;")
    op.create_table(
        'users',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('arweave_address', sa.String(length=43), nullable=False, unique=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        'projects',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('logo_url', sa.Text),
        sa.Column('ao_agent_process_id', sa.String(length=64), unique=True, nullable=False),
        sa.Column('permaweb_url', sa.Text),
        sa.Column('arns_name', sa.String(length=255), unique=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        'sources',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('project_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('source_type', sa.String(length=50), nullable=False),
        sa.Column('original_location', sa.Text, nullable=False),
        sa.Column('arweave_tx_id', sa.String(length=64), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='UPLOADED'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        'processed_content',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('source_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('sources.id', ondelete='CASCADE'), nullable=False),
        sa.Column('content_type', sa.String(length=50), nullable=False),
        sa.Column('data', sa.Text, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        'newsletters',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('project_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('subject', sa.String(length=255), nullable=False),
        sa.Column('body_html', sa.Text, nullable=False),
        sa.Column('arweave_tx_id', sa.String(length=64)),
        sa.Column('published_at', sa.DateTime(timezone=True)),
    )
    op.create_table(
        'agent_tasks',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('project_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('source_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('sources.id', ondelete='SET NULL')),
        sa.Column('task_type', sa.String(length=50), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='PENDING'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

def downgrade() -> None:
    op.drop_table('agent_tasks')
    op.drop_table('newsletters')
    op.drop_table('processed_content')
    op.drop_table('sources')
    op.drop_table('projects')
    op.drop_table('users')
```

```python
# backend/alembic/versions/0002_add_inbox_to_project.py
"""add inbox process id to projects

Revision ID: 0002_add_inbox_to_project
Revises: 0001_init
Create Date: 2025-08-12 00:20:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0002_add_inbox_to_project'
down_revision = '0001_init'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('projects', sa.Column('inbox_process_id', sa.String(length=64), nullable=True, unique=True))

def downgrade() -> None:
    op.drop_column('projects', 'inbox_process_id')
```

```python
# backend/alembic/versions/0003_subscribers_sends.py
"""subscribers and newsletter_sends

Revision ID: 0003_subscribers_sends
Revises: 0002_add_inbox_to_project
Create Date: 2025-08-12 00:40:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0003_subscribers_sends'
down_revision = '0002_add_inbox_to_project'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table(
        'subscribers',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('project_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('email', sa.String(length=320), nullable=False),
        sa.Column('status', sa.String(length=32), nullable=False, server_default='ACTIVE'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_subscribers_project_id", "subscribers", ["project_id"])
    op.create_unique_constraint("uq_subscriber_project_email", "subscribers", ["project_id", "email"])

    op.create_table(
        'newsletter_sends',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('newsletter_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('newsletters.id', ondelete='CASCADE'), nullable=False),
        sa.Column('subscriber_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('subscribers.id', ondelete='CASCADE'), nullable=False),
        sa.Column('status', sa.String(length=32), nullable=False, server_default='QUEUED'),
        sa.Column('error', sa.Text),
        sa.Column('sent_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_newsletter_sends_newsletter_id", "newsletter_sends", ["newsletter_id"])
    op.create_index("ix_newsletter_sends_subscriber_id", "newsletter_sends", ["subscriber_id"])

def downgrade() -> None:
    op.drop_index("ix_newsletter_sends_subscriber_id", table_name="newsletter_sends")
    op.drop_index("ix_newsletter_sends_newsletter_id", table_name="newsletter_sends")
    op.drop_table("newsletter_sends")
    op.drop_constraint("uq_subscriber_project_email", "subscribers", type_="unique")
    op.drop_index("ix_subscribers_project_id", table_name="subscribers")
    op.drop_table("subscribers")
```

```python
# backend/alembic/versions/0004_add_scheduler_pid.py
"""add scheduler_process_id to projects

Revision ID: 0004_add_scheduler_pid
Revises: 0003_subscribers_sends
Create Date: 2025-08-12 01:05:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0004_add_scheduler_pid'
down_revision = '0003_subscribers_sends'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('projects', sa.Column('scheduler_process_id', sa.String(length=64), nullable=True, unique=True))

def downgrade() -> None:
    op.drop_column('projects', 'scheduler_process_id')
```

```python
# backend/alembic/versions/0005_dedupe_sources.py
"""dedupe: add file_sha256 column and URL unique index by project

Revision ID: 0005_dedupe_sources
Revises: 0004_add_scheduler_pid
Create Date: 2025-08-12 01:20:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0005_dedupe_sources'
down_revision = '0004_add_scheduler_pid'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('sources', sa.Column('file_sha256', sa.String(length=64), nullable=True))
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_sources_project_url
        ON sources (project_id, original_location)
        WHERE source_type = 'URL'
    """)
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_sources_project_filehash
        ON sources (project_id, file_sha256)
        WHERE file_sha256 IS NOT NULL
    """)

def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_sources_project_filehash")
    op.execute("DROP INDEX IF EXISTS uq_sources_project_url")
    op.drop_column('sources', 'file_sha256')
```

```python
# backend/alembic/versions/0006_project_template_key.py
"""add template_key to projects

Revision ID: 0006_project_template_key
Revises: 0005_dedupe_sources
Create Date: 2025-08-12 01:28:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0006_project_template_key'
down_revision = '0005_dedupe_sources'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('projects', sa.Column('template_key', sa.String(length=64), nullable=True, server_default='dark'))

def downgrade() -> None:
    op.drop_column('projects', 'template_key')
```

```python
# backend/app/main.py
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.routers import api_router
from app.api.health import router as health_router
from app.api.metrics import router as metrics_router
import time

app = FastAPI(title=settings.PROJECT_NAME)

origins = [o.strip() for o in settings.FRONTEND_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    allow_credentials=True,
)

RATE_LIMIT = 100
WINDOW = 10.0
_requests: dict[str, list[float]] = {}

@app.middleware("http")
async def rate_limit_and_size(request: Request, call_next):
    cl = request.headers.get("content-length")
    if cl and cl.isdigit() and int(cl) > settings.MAX_UPLOAD_BYTES:
        return Response("Payload Too Large", status_code=413)
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    arr = [t for t in _requests.get(ip, []) if now - t < WINDOW]
    if len(arr) >= RATE_LIMIT:
        return Response("Too Many Requests", status_code=429)
    arr.append(now)
    _requests[ip] = arr
    return await call_next(request)

app.include_router(health_router, prefix="/api")
app.include_router(metrics_router, prefix="/api")
app.include_router(api_router, prefix=settings.API_V1_PREFIX)
```

```python
# backend/app/api/health.py
from fastapi import APIRouter
import httpx
from app.core.config import settings

router = APIRouter()

@router.get("/health")
async def health():
    ok_bridge = False
    try:
        async with httpx.AsyncClient(timeout=5) as c:
            r = await c.get(f"{settings.AO_BRIDGE_URL}/health")
            ok_bridge = r.status_code in (200,)
    except Exception:
        ok_bridge = False
    return {"ok": True, "bridge": ok_bridge}
```

```python
# backend/app/api/metrics.py
from fastapi import APIRouter, Response
from app.db.session import AsyncSessionLocal
from sqlalchemy import text

router = APIRouter()

@router.get("/metrics")
async def metrics():
    async with AsyncSessionLocal() as db:
        res = await db.execute(text("SELECT COUNT(*) FROM projects"))
        projects = res.scalar_one()
        res = await db.execute(text("SELECT COUNT(*) FROM sources"))
        sources = res.scalar_one()
        res = await db.execute(text("SELECT COUNT(*) FROM newsletters"))
        newsletters = res.scalar_one()
    lines = [
        "# HELP permapress_projects_total Count of projects",
        "# TYPE permapress_projects_total gauge",
        f"permapress_projects_total {projects}",
        "# HELP permapress_sources_total Count of sources",
        "# TYPE permapress_sources_total gauge",
        f"permapress_sources_total {sources}",
        "# HELP permapress_newsletters_total Count of newsletters",
        "# TYPE permapress_newsletters_total gauge",
        f"permapress_newsletters_total {newsletters}",
    ]
    return Response("\n".join(lines) + "\n", media_type="text/plain")
```

```python
# backend/app/api/v1/routers.py
from fastapi import APIRouter
from .endpoints import auth, projects, sources, tasks, newsletters, callbacks, events, subscribers, uploads

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(projects.router, prefix="/projects", tags=["projects"])
api_router.include_router(sources.router, prefix="/projects", tags=["sources"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
api_router.include_router(newsletters.router, prefix="/projects", tags=["newsletters"])
api_router.include_router(subscribers.router, prefix="/projects", tags=["subscribers"])
api_router.include_router(callbacks.router, prefix="", tags=["callbacks"])
api_router.include_router(events.router, prefix="", tags=["events"])
api_router.include_router(uploads.router, prefix="/api/v1", tags=["uploads"])
```

```python
# backend/app/api/v1/endpoints/auth.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import secrets, time
from app.db.session import get_session
from app.db.models.user import User
from app.schemas.auth import ChallengeRequest, ChallengeResponse, VerifyRequest, TokenResponse
from app.core.security import arweave_address_from_pubkey, verify_arweave_signature
from jose import jwt
from app.core.config import settings
import sqlalchemy as sa
from datetime import datetime, timedelta

router = APIRouter()
NONCES: dict[str, tuple[str, float]] = {}

def _issue_tokens(user_id: str, address: str):
    now = datetime.utcnow()
    access = jwt.encode(
        {"sub": user_id, "addr": address, "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)},
        settings.SECRET_KEY,
        algorithm="HS256",
    )
    refresh = jwt.encode(
        {"sub": user_id, "addr": address, "exp": now + timedelta(minutes=settings.REFRESH_TOKEN_EXPIRE_MINUTES)},
        settings.REFRESH_SECRET,
        algorithm="HS256",
    )
    return access, refresh

@router.post("/challenge", response_model=ChallengeResponse)
async def challenge(payload: ChallengeRequest):
    nonce = secrets.token_urlsafe(16)
    NONCES[payload.address] = (nonce, time.time() + 300)
    return ChallengeResponse(nonce=nonce)

@router.post("/verify")
async def verify(payload: VerifyRequest, db: AsyncSession = Depends(get_session)):
    rec = NONCES.get(payload.address)
    if not rec:
        raise HTTPException(400, "No challenge for address")
    nonce, exp = rec
    if nonce != payload.nonce or time.time() > exp:
        raise HTTPException(400, "Invalid or expired nonce")
    message = f"Perma-Press Login:{payload.nonce}".encode()
    if not verify_arweave_signature(message, payload.signature, payload.public_key):
        raise HTTPException(401, "Invalid signature")
    derived = arweave_address_from_pubkey(payload.public_key)
    if derived != payload.address:
        raise HTTPException(401, "Pubkey/address mismatch")
    del NONCES[payload.address]
    result = await db.execute(sa.select(User).where(User.arweave_address == payload.address))
    user = result.scalar_one_or_none()
    if not user:
        user = User(arweave_address=payload.address)
        db.add(user)
        await db.commit()
        await db.refresh(user)
    access, refresh = _issue_tokens(str(user.id), user.arweave_address)
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}

@router.post("/refresh", response_model=TokenResponse)
async def refresh(body: dict):
    token = body.get("refresh_token")
    if not token:
        raise HTTPException(400, "Missing refresh_token")
    try:
        payload = jwt.decode(token, settings.REFRESH_SECRET, algorithms=["HS256"])
    except Exception:
        raise HTTPException(401, "Invalid refresh token")
    user_id = payload.get("sub")
    addr = payload.get("addr")
    access, _ = _issue_tokens(user_id, addr)
    return TokenResponse(access_token=access)
```

```python
# backend/app/api/v1/endpoints/projects.py
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectOut
from app.services.ao_service import ao_service
from app.services.publish_service import publish_service
from jose import jwt
from app.core.config import settings
from typing import List
import os

router = APIRouter()

async def current_user(authorization: str | None = Header(default=None), db: AsyncSession = Depends(get_session)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing token")
    t = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(t, settings.SECRET_KEY, algorithms=["HS256"])
    except Exception:
        raise HTTPException(401, "Invalid token")
    uid = payload.get("sub")
    if not uid:
        raise HTTPException(401, "Invalid token payload")
    res = await db.execute(sa.select(User).where(User.id == uid))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "User not found")
    return user

@router.get("", response_model=List[ProjectOut])
async def list_projects(db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.user_id == user.id).order_by(Project.created_at.desc()))
    return res.scalars().all()

@router.post("", response_model=ProjectOut)
async def create_project(body: ProjectCreate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    bundle = await ao_service.spawn_agent(owner_address=user.arweave_address, project_name=body.name, logo=body.logo_url)
    agent_pid = bundle["agentProcessId"]
    inbox_pid = bundle["inboxProcessId"]
    scheduler_pid = bundle.get("schedulerProcessId")
    project = Project(
        user_id=user.id,
        name=body.name,
        logo_url=body.logo_url,
        ao_agent_process_id=agent_pid,
        inbox_process_id=inbox_pid,
        scheduler_process_id=scheduler_pid,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)

    apus_id = settings.AO_APUS_PROCESS_ID
    randao_id = settings.AO_RANDAO_PROCESS_ID
    orbit_id = os.getenv("AO_ORBIT_PROCESS_ID", "")

    if not apus_id or "APUS_MAIN_PROCESS_ID" in apus_id:
        raise HTTPException(500, "AO_APUS_PROCESS_ID is not configured")
    if not randao_id or "RANDAO_PROCESS_ID" in randao_id:
        raise HTTPException(500, "AO_RANDAO_PROCESS_ID is not configured")
    if not orbit_id or "ORBIT_PROCESS_ID" in orbit_id:
        raise HTTPException(500, "AO_ORBIT_PROCESS_ID is not configured")

    await ao_service.send(agent_pid, "Init", tags={
        "Name": body.name,
        "Logo": body.logo_url or "",
        "Apus": apus_id,
        "Randao": randao_id,
        "Orbit": orbit_id,
        "Inbox": inbox_pid
    })
    await ao_service.register_inbox(str(project.id), inbox_pid)

    if scheduler_pid:
        await ao_service.register_scheduler(str(project.id), scheduler_pid, agent_pid)
        await ao_service.send(scheduler_pid, "InitScheduler", tags={"Agent": agent_pid})

    return project

@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    return proj

@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(project_id: str, body: ProjectUpdate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if body.name is not None: proj.name = body.name
    if body.logo_url is not None: proj.logo_url = body.logo_url
    if body.arns_name is not None: proj.arns_name = body.arns_name
    if body.template_key is not None: proj.template_key = body.template_key
    await db.commit()
    await db.refresh(proj)
    return proj

@router.delete("/{project_id}")
async def delete_project(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    await db.delete(proj)
    await db.commit()
    return {"ok": True}

@router.post("/{project_id}/schedule/run-now")
async def run_schedule_now(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if not proj.scheduler_process_id:
        raise HTTPException(400, "Scheduler not configured")
    await ao_service.send(proj.scheduler_process_id, "Tick", tags={})
    return {"ok": True}

@router.post("/{project_id}/update-arns")
async def update_arns(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if not proj.arns_name:
        raise HTTPException(400, "ARNS name not set on project")
    if not proj.permaweb_url or not proj.permaweb_url.startswith("https://arweave.net/"):
        raise HTTPException(400, "No published site to point ARNS at")
    manifest_id = proj.permaweb_url.rsplit("/", 1)[-1]
    ok = await publish_service.update_arns(proj.arns_name, manifest_id)
    return {"ok": ok}
```

AI Tutor Dev:
```python
# backend/app/api/v1/endpoints/sources.py
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.db.models.source import Source
from app.db.models.agent_task import AgentTask
from app.schemas.source import SourceURLCreate
from app.schemas.task import TaskOut
from app.services.ao_service import ao_service
from app.services.storage_service import upload_bytes_to_gateway, sha256_hex
from .projects import current_user
from app.core.config import settings
from urllib.parse import urlparse

router = APIRouter()

def _is_valid_http_url(u: str) -> bool:
    try:
        p = urlparse(u)
        return p.scheme in ("http", "https") and bool(p.netloc)
    except Exception:
        return False

def _allowed(ct: str) -> bool:
    allowed = [s.strip() for s in settings.ALLOWED_UPLOAD_CONTENT_TYPES.split(",") if s.strip()]
    return any([ct == a or (a.endswith("/*") and ct.startswith(a.split("/")[0] + "/")) for a in allowed])

@router.get("/{project_id}/sources")
async def list_sources(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    res = await db.execute(sa.select(Source).where(Source.project_id == project.id).order_by(Source.created_at.desc()))
    return res.scalars().all()

@router.post("/{project_id}/sources/url", response_model=TaskOut)
async def add_source_url(project_id: str, body: SourceURLCreate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    if not _is_valid_http_url(str(body.url)): raise HTTPException(422, "URL must start with http(s) and be valid")
    # Dedup URL
    existing = (await db.execute(sa.select(Source).where(Source.project_id == project.id, Source.source_type == "URL", Source.original_location == str(body.url)))).scalar_one_or_none()
    if existing:
        task = AgentTask(project_id=project.id, source_id=existing.id, task_type="PROCESS_SOURCE", status="PENDING")
        db.add(task); await db.commit(); await db.refresh(task)
        await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
            "SourceTX": existing.arweave_tx_id, "SourceType": "URL", "SourceId": str(existing.id), "TaskId": str(task.id)
        })
        return task
    source = Source(project_id=project.id, source_type="URL", original_location=str(body.url), arweave_tx_id=str(body.url), status="UPLOADED")
    db.add(source); await db.commit(); await db.refresh(source)
    task = AgentTask(project_id=project.id, source_id=source.id, task_type="PROCESS_SOURCE", status="PENDING")
    db.add(task); await db.commit(); await db.refresh(task)
    await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
        "SourceTX": source.arweave_tx_id, "SourceType": "URL", "SourceId": str(source.id), "TaskId": str(task.id)
    })
    return task

@router.post("/{project_id}/sources/file", response_model=TaskOut)
async def add_source_file(project_id: str, file: UploadFile = File(...), db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    data = await file.read()
    if len(data) > settings.MAX_UPLOAD_BYTES: raise HTTPException(413, f"File too large (>{settings.MAX_UPLOAD_BYTES} bytes)")
    if not file.content_type or not _allowed(file.content_type): raise HTTPException(415, f"Unsupported content type: {file.content_type}")
    digest = sha256_hex(data)
    existing = (await db.execute(sa.select(Source).where(Source.project_id == project.id, Source.file_sha256 == digest))).scalar_one_or_none()
    if existing:
        task = AgentTask(project_id=project.id, source_id=existing.id, task_type="PROCESS_SOURCE", status="PENDING")
        db.add(task); await db.commit(); await db.refresh(task)
        await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
            "SourceTX": existing.arweave_tx_id, "SourceType": existing.source_type, "SourceId": str(existing.id), "TaskId": str(task.id)
        })
        return task
    tx_id = await upload_bytes_to_gateway(file.filename, data, file.content_type or "application/octet-stream")
    if not tx_id: raise HTTPException(500, "Upload failed")
    source = Source(project_id=project.id, source_type=file.content_type or "BINARY", original_location=file.filename, arweave_tx_id=tx_id, file_sha256=digest, status="UPLOADED")
    db.add(source); await db.commit(); await db.refresh(source)
    task = AgentTask(project_id=project.id, source_id=source.id, task_type="PROCESS_SOURCE", status="PENDING")
    db.add(task); await db.commit(); await db.refresh(task)
    await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
        "SourceTX": tx_id, "SourceType": source.source_type, "SourceId": str(source.id), "TaskId": str(task.id)
    })
    return task
```

```python
# backend/app/api/v1/endpoints/newsletters.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.db.models.newsletter import Newsletter
from app.schemas.newsletter import NewsletterConfig, NewsletterPreview, NewsletterPublish
from app.services.ao_service import ao_service
from app.services.publish_service import publish_service, render_index, render_archive, render_issue_page, render_rss, theme_css
from .projects import current_user
from datetime import datetime

router = APIRouter()

@router.post("/{project_id}/generate", response_model=NewsletterPreview)
async def generate(project_id: str, cfg: NewsletterConfig, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    resp = await ao_service.send(project.ao_agent_process_id, "GenerateNewsletter", tags={"Title": cfg.title, "Subject": cfg.subject, "Logo": cfg.logo_url or ""})
    html = resp.get("data", "")
    if not html:
        raise HTTPException(400, "Agent did not return preview")
    nl = Newsletter(project_id=project.id, title=cfg.title, subject=cfg.subject, body_html=html)
    db.add(nl)
    await db.commit()
    await db.refresh(nl)
    return NewsletterPreview(newsletter_id=nl.id, html_content=html)

@router.post("/{project_id}/publish")
async def publish(project_id: str, body: NewsletterPublish, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    nl = (await db.execute(sa.select(Newsletter).where(Newsletter.id == body.newsletter_id, Newsletter.project_id == project.id))).scalar_one_or_none()
    if not nl: raise HTTPException(404, "Newsletter not found")

    res = await db.execute(sa.select(Newsletter).where(Newsletter.project_id == project.id).order_by(Newsletter.published_at.desc().nullslast(), Newsletter.title.desc()))
    issues = res.scalars().all()
    if nl not in issues: issues.insert(0, nl)

    def mk_issue(n: Newsletter, idx: int):
        slug = f"issue-{idx+1}"
        dt = n.published_at or datetime.utcnow()
        return {
            "slug": slug,
            "title": n.title,
            "date": dt.strftime("%Y-%m-%d"),
            "rfc2822": dt.strftime("%a, %d %b %Y %H:%M:%S GMT"),
            "html": n.body_html
        }
    issue_dicts = [mk_issue(n, i) for i, n in enumerate(issues)]
    latest = issue_dicts[0]
    base_url = "."

    css = theme_css(project.template_key)
    files = {
        "index.html": render_index(project.name, project.logo_url, latest, base_url),
        "archive.html": render_archive(project.name, issue_dicts),
        "assets/styles.css": css,
        "rss.xml": render_rss(project.name, base_url, issue_dicts),
    }
    for it in issue_dicts:
        files[f"issues/{it['slug']}.html"] = render_issue_page(it["title"], it["html"])

    manifest_id = await publish_service.publish_site(files)
    nl.arweave_tx_id = manifest_id
    nl.published_at = datetime.utcnow()
    project.permaweb_url = f"https://arweave.net/{manifest_id}"
    await db.commit()

    if project.arns_name:
        await publish_service.update_arns(project.arns_name, manifest_id)

    return {"permaweb_url": project.permaweb_url, "tx_id": manifest_id}
```

```python
# backend/app/api/v1/endpoints/events.py
from __future__ import annotations
from fastapi import APIRouter, Request, HTTPException, Depends, Header, Query
from fastapi.responses import StreamingResponse
import asyncio
from jose import jwt
from app.core.config import settings
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.project import Project
from app.services.events import event_bus

router = APIRouter()

async def validate_project_access(project_id: str, token: str | None, db: AsyncSession) -> Project:
    if not token:
        raise HTTPException(status_code=401, detail="Missing token")
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
    uid = payload.get("sub")
    if not uid:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == uid))
    project = res.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.get("/projects/{project_id}/events")
async def project_events(request: Request, project_id: str, token: str = Query(None), authorization: str | None = Header(default=None), db: AsyncSession = Depends(get_session)):
    bearer = None
    if authorization and authorization.startswith("Bearer "):
        bearer = authorization.split(" ", 1)[1]
    tok = token or bearer
    await validate_project_access(project_id, tok, db)

    queue = await event_bus.subscribe(project_id)

    async def event_stream():
        yield ": connected\n\n"
        try:
          while True:
            if await request.is_disconnected():
                break
            try:
                evt = await asyncio.wait_for(queue.get(), timeout=15.0)
                from json import dumps
                yield f"data: {dumps(evt)}\n\n"
            except asyncio.TimeoutError:
                yield "event: ping\ndata: {}\n\n"
        finally:
            await event_bus.unsubscribe(project_id, queue)

    return StreamingResponse(event_stream(), media_type="text/event-stream")
```

```python
# backend/app/api/v1/endpoints/callbacks.py
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from uuid import UUID
from app.db.session import get_session
from app.db.models.project import Project
from app.db.models.agent_task import AgentTask
from app.db.models.source import Source
from app.db.models.processed_content import ProcessedContent
from app.services.events import event_bus

router = APIRouter()

class AgentEvent(BaseModel):
    project_id: UUID
    event: str
    task_id: str | None = None
    source_id: str | None = None
    status: str | None = None
    data: str | None = None

@router.post("/agent/callback")
async def agent_callback(evt: AgentEvent, db: AsyncSession = Depends(get_session)):
    proj = (await db.execute(sa.select(Project).where(Project.id == evt.project_id))).scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if evt.event == "TASK_UPDATE":
        if evt.task_id:
            task = (await db.execute(sa.select(AgentTask).where(AgentTask.id == evt.task_id))).scalar_one_or_none()
            if task and evt.status:
                task.status = evt.status
        if evt.source_id:
            src = (await db.execute(sa.select(Source).where(Source.id == evt.source_id))).scalar_one_or_none()
            if src and evt.status:
                src.status = "PROCESSED" if evt.status == "COMPLETED" else ("PROCESSING" if evt.status == "IN_PROGRESS" else src.status)
        if evt.source_id and evt.data and (evt.status == "COMPLETED"):
            pc = ProcessedContent(source_id=evt.source_id, content_type="SUMMARY", data=evt.data)
            db.add(pc)
        await db.commit()
        await event_bus.publish(str(proj.id), {
            "type": "TASK_UPDATE",
            "task_id": evt.task_id,
            "source_id": evt.source_id,
            "status": evt.status,
        })
        return {"ok": True}
    elif evt.event == "NEWSLETTER_READY":
        await event_bus.publish(str(proj.id), {
            "type": "NEWSLETTER_READY",
            "html": evt.data or ""
        })
        return {"ok": True}
    else:
        return {"ok": False, "reason": "Unknown event"}
```

```python
# backend/app/api/v1/endpoints/tasks.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.agent_task import AgentTask
from app.schemas.task import TaskOut
from .projects import current_user

router = APIRouter()

@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: str, db: AsyncSession = Depends(get_session), user=Depends(current_user)):
    task = (await db.execute(sa.select(AgentTask).where(AgentTask.id == task_id))).scalar_one_or_none()
    if not task: raise HTTPException(404, "Task not found")
    return task
```

```python
# backend/app/api/v1/endpoints/uploads.py
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from .projects import current_user
from app.core.config import settings
from app.services.storage_service import upload_bytes_to_gateway

router = APIRouter()

def _is_image(ct: str) -> bool:
    return ct.startswith("image/")

@router.post("/uploads/logo")
async def upload_logo(file: UploadFile = File(...), db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    data = await file.read()
    if len(data) > min(settings.MAX_UPLOAD_BYTES, 5 * 1024 * 1024):
        raise HTTPException(413, "Image too large")
    if not _is_image(file.content_type or ""):
        raise HTTPException(415, f"Unsupported content type: {file.content_type}")
    tx_id = await upload_bytes_to_gateway(file.filename, data, file.content_type or "application/octet-stream")
    if not tx_id:
        raise HTTPException(500, "Upload failed")
    url = f"{settings.ARWEAVE_GATEWAY.rstrip('/')}/{tx_id}"
    return { "tx_id": tx_id, "url": url }
```

```python
# backend/app/core/config.py
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Perma-Press API"
    API_V1_PREFIX: str = "/api/v1"
    SECRET_KEY: str = "CHANGE_ME"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_SECRET: str = "CHANGE_ME_REFRESH"
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    DATABASE_URL: str

    AO_BRIDGE_URL: str = "http://ao-bridge:8787"
    AO_APUS_PROCESS_ID: str = "APUS_MAIN_PROCESS_ID"
    AO_RANDAO_PROCESS_ID: str = "RANDAO_PROCESS_ID"

    ARWEAVE_GATEWAY: str = "https://arweave.net"
    IRYS_NODE_URL: str = "https://node2.irys.xyz"

    FRONTEND_ORIGINS: str = "http://localhost:3000"
    MAX_UPLOAD_BYTES: int = 50 * 1024 * 1024
    ALLOWED_UPLOAD_CONTENT_TYPES: str = "application/pdf,text/plain,text/markdown,application/zip,application/x-zip-compressed,video/mp4,audio/mpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document"

    BACKEND_PUBLIC_BASE_URL: str = "http://localhost:8000"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

settings = Settings()
```

```python
# backend/app/core/security.py
import base64
import hashlib
from typing import Optional

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.asymmetric.utils import Prehashed

def _b64url_decode(s: str) -> bytes:
    pad = '=' * (-len(s) % 4)
    return base64.urlsafe_b64decode(s + pad)

def arweave_address_from_pubkey(pubkey_b64url: str) -> str:
    owner_bytes = _b64url_decode(pubkey_b64url)
    digest = hashlib.sha256(owner_bytes).digest()
    return base64.urlsafe_b64encode(digest).decode().rstrip("=")

def verify_arweave_signature(message: bytes, signature_b64url: str, owner_pubkey_b64url: str) -> bool:
    try:
        signature = _b64url_decode(signature_b64url)
        owner_bytes = _b64url_decode(owner_pubkey_b64url)
        n = int.from_bytes(owner_bytes, byteorder="big", signed=False)
        e = 65537
        public_key = rsa.RSAPublicNumbers(e, n).public_key()
        digest = hashlib.sha256(message).digest()
        public_key.verify(
            signature,
            digest,
            padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=padding.PSS.MAX_LENGTH),
            Prehashed(hashes.SHA256()),
        )
        return True
    except Exception:
        return False
```

```python
# backend/app/db/base.py
from sqlalchemy.orm import DeclarativeBase

class Base(DeclarativeBase):
    pass
```

```python
# backend/app/db/session.py
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.core.config import settings

engine = create_async_engine(settings.DATABASE_URL, pool_pre_ping=True)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

async def get_session() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session
```

```python
# backend/app/db/models/__init__.py
# Empty init to mark package
```

```python
# backend/app/db/models/agent_task.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class AgentTask(Base):
    __tablename__ = "agent_tasks"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    source_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("sources.id", ondelete="SET NULL"), nullable=True)
    task_type = sa.Column(sa.String(50), nullable=False)  # PROCESS_SOURCE, GENERATE_NEWSLETTER, PUBLISH
    status = sa.Column(sa.String(50), nullable=False, server_default="PENDING")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
    updated_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now())
```

```python
# backend/app/db/models/newsletter.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Newsletter(Base):
    __tablename__ = "newsletters"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = sa.Column(sa.String(255), nullable=False)
    subject = sa.Column(sa.String(255), nullable=False)
    body_html = sa.Column(sa.Text, nullable=False)
    arweave_tx_id = sa.Column(sa.String(64), nullable=True)
    published_at = sa.Column(sa.DateTime(timezone=True), nullable=True)
```

```python
# backend/app/db/models/newsletter_send.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class NewsletterSend(Base):
    __tablename__ = "newsletter_sends"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    newsletter_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("newsletters.id", ondelete="CASCADE"), nullable=False, index=True)
    subscriber_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("subscribers.id", ondelete="CASCADE"), nullable=False, index=True)
    status = sa.Column(sa.String(32), nullable=False, server_default="QUEUED")
    error = sa.Column(sa.Text, nullable=True)
    sent_at = sa.Column(sa.DateTime(timezone=True), nullable=True)
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
```

```python
# backend/app/db/models/processed_content.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class ProcessedContent(Base):
    __tablename__ = "processed_content"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("sources.id", ondelete="CASCADE"), nullable=False)
    content_type = sa.Column(sa.String(50), nullable=False)  # TRANSCRIPT, SUMMARY, TEXT
    data = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
```

```python
# backend/app/db/models/project.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Project(Base):
    __tablename__ = "projects"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = sa.Column(sa.String(255), nullable=False)
    logo_url = sa.Column(sa.Text, nullable=True)
    ao_agent_process_id = sa.Column(sa.String(64), unique=True, nullable=False)
    inbox_process_id = sa.Column(sa.String(64), unique=True, nullable=True)
    scheduler_process_id = sa.Column(sa.String(64), unique=True, nullable=True)
    permaweb_url = sa.Column(sa.Text, nullable=True)
    arns_name = sa.Column(sa.String(255), unique=True, nullable=True)
    template_key = sa.Column(sa.String(64), nullable=True, server_default="dark")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
```

```python
# backend/app/db/models/source.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Source(Base):
    __tablename__ = "sources"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    source_type = sa.Column(sa.String(50), nullable=False)
    original_location = sa.Column(sa.Text, nullable=False)
    arweave_tx_id = sa.Column(sa.String(64), nullable=False)
    file_sha256 = sa.Column(sa.String(64), nullable=True)
    status = sa.Column(sa.String(50), nullable=False, server_default="UPLOADED")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
    __table_args__ = (sa.Index("ix_sources_project_created", "project_id", "created_at"),)
```

```python
# backend/app/db/models/subscriber.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Subscriber(Base):
    __tablename__ = "subscribers"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    email = sa.Column(sa.String(320), nullable=False)
    status = sa.Column(sa.String(32), nullable=False, server_default="ACTIVE")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
    __table_args__ = (sa.UniqueConstraint("project_id", "email", name="uq_subscriber_project_email"),)
```

```python
# backend/app/db/models/user.py
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class User(Base):
    __tablename__ = "users"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    arweave_address = sa.Column(sa.String(43), unique=True, nullable=False)
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
```

```python
# backend/app/schemas/auth.py
from pydantic import BaseModel

class ChallengeRequest(BaseModel):
    address: str

class ChallengeResponse(BaseModel):
    nonce: str

class VerifyRequest(BaseModel):
    address: str
    public_key: str  # base64url modulus "owner"
    signature: str   # base64url
    nonce: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
```

```python
# backend/app/schemas/bulk.py
from pydantic import BaseModel, HttpUrl
from typing import List

class BulkURLs(BaseModel):
    urls: List[HttpUrl]
```

```python
# backend/app/schemas/newsletter.py
from pydantic import BaseModel
from uuid import UUID
from typing import Optional

class NewsletterConfig(BaseModel):
    title: str
    subject: str
    logo_url: Optional[str] = None

class NewsletterPreview(BaseModel):
    newsletter_id: UUID
    html_content: str

class NewsletterPublish(BaseModel):
    newsletter_id: UUID
```

```python
# backend/app/schemas/processed.py
from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

class ProcessedContentOut(BaseModel):
    id: UUID
    source_id: UUID
    content_type: str
    data: str
    created_at: datetime

    class Config:
        from_attributes = True
```

```python
# backend/app/schemas/project.py
from pydantic import BaseModel
from uuid import UUID
from typing import Optional

class ProjectCreate(BaseModel):
    name: str
    logo_url: Optional[str] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    arns_name: Optional[str] = None
    template_key: Optional[str] = None

class ProjectOut(BaseModel):
    id: UUID
    name: str
    logo_url: Optional[str]
    ao_agent_process_id: str
    permaweb_url: Optional[str]
    arns_name: Optional[str]
    template_key: Optional[str]
    class Config:
        from_attributes = True
```

```python
# backend/app/schemas/source.py
from pydantic import BaseModel, HttpUrl
from uuid import UUID
from typing import Optional
from datetime import datetime

class SourceURLCreate(BaseModel):
    url: HttpUrl

class SourceOut(BaseModel):
    id: UUID
    source_type: str
    original_location: str
    arweave_tx_id: str
    status: str
    class Config:
        from_attributes = True

class SourceListItem(BaseModel):
    id: UUID
    source_type: str
    original_location: str
    status: str
    created_at: datetime
    class Config:
        from_attributes = True
```

```python
# backend/app/schemas/subscriber.py
from pydantic import BaseModel, EmailStr
from typing import List
from uuid import UUID
from datetime import datetime

class SubscriberCreate(BaseModel):
    email: EmailStr

class SubscriberOut(BaseModel):
    id: UUID
    email: EmailStr
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
```

```python
# backend/app/schemas/task.py
from pydantic import BaseModel
from uuid import UUID

class TaskOut(BaseModel):
    id: UUID
    status: str
    class Config:
        from_attributes = True
```

```python
# backend/app/schemas/user.py
from pydantic import BaseModel
from uuid import UUID

class UserOut(BaseModel):
    id: UUID
    arweave_address: str
    class Config:
        from_attributes = True
```

```python
# backend/app/services/ao_service.py
import httpx
from app.core.config import settings

class AOService:
    def __init__(self):
        self.base = settings.AO_BRIDGE_URL

    async def spawn_agent(self, owner_address: str, project_name: str, logo: str|None):
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(f"{self.base}/spawn-bundle", json={
                "owner": owner_address,
                "projectName": project_name,
                "logo": logo
            })
            resp.raise_for_status()
            return resp.json()

    async def register_inbox(self, project_id: str, inbox_process_id: str):
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"{self.base}/register-inbox", json={
                "projectId": project_id,
                "inboxProcessId": inbox_process_id
            })
            resp.raise_for_status()
            return True

    async def register_scheduler(self, project_id: str, scheduler_process_id: str, agent_process_id: str):
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"{self.base}/register-scheduler", json={
                "projectId": project_id,
                "schedulerProcessId": scheduler_process_id,
                "agentProcessId": agent_process_id
            })
            resp.raise_for_status()
            return True

    async def send(self, process_id: str, action: str, tags: dict[str, str] | None = None, data: str | None = None):
        payload = {"processId": process_id, "action": action, "tags": tags or {}, "data": data or ""}
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(f"{self.base}/send", json=payload)
            resp.raise_for_status()
            return resp.json()

ao_service = AOService()
```

```python
# backend/app/services/email_service.py
import os
import httpx
from typing import Optional

RESEND_API_KEY = os.getenv("RESEND_API_KEY")
RESEND_API_URL = "https://api.resend.com/emails"

class EmailService:
    async def send_email(self, to: str, subject: str, html: str, from_addr: Optional[str] = None) -> bool:
        from_addr = from_addr or "no-reply@perma-press.example"
        if not RESEND_API_KEY:
            return True
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                RESEND_API_URL,
                headers={"Authorization": f"Bearer {RESEND_API_KEY}", "Content-Type": "application/json"},
                json={"from": from_addr, "to": [to], "subject": subject, "html": html},
            )
            return resp.status_code in (200, 202)

email_service = EmailService()
```

```python
# backend/app/services/events.py
from __future__ import annotations
import asyncio
from collections import defaultdict
from typing import Any, Dict, List

class EventBus:
    def __init__(self) -> None:
        self._listeners: Dict[str, List[asyncio.Queue]] = defaultdict(list)
        self._lock = asyncio.Lock()

    async def subscribe(self, project_id: str) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        async with self._lock:
            self._listeners[project_id].append(q)
        return q

    async def unsubscribe(self, project_id: str, q: asyncio.Queue) -> None:
        async with self._lock:
            if project_id in self._listeners:
                try:
                    self._listeners[project_id].remove(q)
                except ValueError:
                    pass

    async def publish(self, project_id: str, event: Dict[str, Any]) -> None:
        async with self._lock:
            listeners = list(self._listeners.get(project_id, []))
        for q in listeners:
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                pass

event_bus = EventBus()
```

```python
# backend/app/services/publish_service.py
from typing import Dict, List
from app.core.config import settings
import httpx

THEME_CSS_DARK = """
:root{--bg:#0b0d10;--fg:#e5e7eb;--muted:#9ca3af;--accent:#60a5fa}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg)}
.container{max-width:860px;margin:0 auto;padding:24px}
header{display:flex;align-items:center;gap:12px;margin-bottom:24px}
header img{height:48px}
a{color:var(--accent);text-decoration:none}
.card{border:1px solid #1f2937;border-radius:8px;padding:16px;background:#111827;margin-bottom:16px}
footer{margin-top:48px;color:var(--muted);font-size:12px}
"""
THEME_CSS_LIGHT = """
:root{--bg:#ffffff;--fg:#111827;--muted:#6b7280;--accent:#2563eb}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg)}
.container{max-width:860px;margin:0 auto;padding:24px}
header{display:flex;align-items:center;gap:12px;margin-bottom:24px}
header img{height:48px}
a{color:var(--accent);text-decoration:none}
.card{border:1px solid #e5e7eb;border-radius:8px;padding:16px;background:#f9fafb;margin-bottom:16px}
footer{margin-top:48px;color:var(--muted);font-size:12px}
"""

def theme_css(key: str|None) -> str:
    if key == "light":
        return THEME_CSS_LIGHT
    return THEME_CSS_DARK

def render_index(project_name: str, logo: str|None, latest: Dict, base_url: str) -> str:
    logo_html = f"<img src='{logo}' alt='logo' />" if logo else ""
    body = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{project_name} — Home</title><link rel="stylesheet" href="assets/styles.css"></head>
<body><div class="container">
<header>{logo_html}<h1>{project_name}</h1></header>
<section class="card">
  <h2>Latest Issue</h2>
  <div><a href="issues/{latest['slug']}.html">{latest['title']}</a></div>
  <small class="muted">{latest['date']}</small>
</section>
<section class="card">
  <h2>Archive</h2>
  <p>See all issues in the <a href="archive.html">archive</a>.</p>
</section>
<footer>Powered by Perma-Press on Arweave • <a href="rss.xml">RSS</a></footer>
</div></body></html>"""
    return body

def render_archive(project_name: str, issues: List[Dict]) -> str:
    items = "\n".join([f"<li><a href='issues/{i['slug']}.html'>{i['title']}</a> <small class='muted'>({i['date']})</small></li>" for i in issues])
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{project_name} — Archive</title><link rel="stylesheet" href="assets/styles.css"></head>
<body><div class="container">
<header><h1>Archive</h1></header>
<ul>{items}</ul>
<footer><a href="index.html">Home</a></footer>
</div></body></html>"""

def render_issue_page(title: str, body_html: str) -> str:
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><link rel="stylesheet" href="../assets/styles.css"></head>
<body><div class="container">
<header><h1>{title}</h1></header>
<main class="card">{body_html}</main>
<footer><a href="../index.html">Home</a></footer>
</div></body></html>"""

def render_rss(project_name: str, base_url: str, issues: List[Dict]) -> str:
    items = "\n".join([f"""
<item>
  <title>{i['title']}</title>
  <link>{base_url}/issues/{i['slug']}.html</link>
  <guid isPermaLink="true">{base_url}/issues/{i['slug']}.html</guid>
  <pubDate>{i['rfc2822']}</pubDate>
</item>""" for i in issues[:20]])
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>{project_name}</title>
  <link>{base_url}</link>
  <description>{project_name} Newsletter</description>
  {items}
</channel>
</rss>"""

class PublishService:
    async def publish_site(self, files: Dict[str, str]) -> str:
        async with httpx.AsyncClient(timeout=180) as client:
            resp = await client.post(f"{settings.AO_BRIDGE_URL}/upload-manifest", json={"files": files})
            resp.raise_for_status()
            return resp.json()["manifestId"]

    async def update_arns(self, name: str, manifest_id: str) -> bool:
        # stub for ARNS update flow; integrate AR.IO when available
        return True

publish_service = PublishService()
```

```python
# backend/app/services/storage_service.py
import base64
import httpx
import hashlib
from app.core.config import settings

def sha256_hex(data: bytes) -> str:
    import hashlib as _h
    return _h.sha256(data).hexdigest()

async def upload_bytes_to_gateway(name: str, data: bytes, content_type: str) -> str:
    payload = {
        "name": name,
        "contentType": content_type,
        "dataBase64": base64.b64encode(data).decode()
    }
    async with httpx.AsyncClient(timeout=180) as client:
        resp = await client.post(f"{settings.AO_BRIDGE_URL}/upload-file", json=payload)
        resp.raise_for_status()
        return resp.json().get("txId", "")
```

```python
# backend/app/services/unsubscribe_tokens.py
from datetime import datetime, timedelta
from jose import jwt
from app.core.config import settings

def sign_unsub_token(subscriber_id: str, ttl_hours: int = 365*5) -> str:
    now = datetime.utcnow()
    exp = now + timedelta(hours=ttl_hours)
    return jwt.encode({"sid": subscriber_id, "exp": exp}, settings.REFRESH_SECRET, algorithm="HS256")

def verify_unsub_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.REFRESH_SECRET, algorithms=["HS256"])
        return payload.get("sid")
    except Exception:
        return None
```

```python
# backend/app/tests/conftest.py
import asyncio
import os
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine
from app.main import app
from app.db.base import Base

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop()
    yield loop

@pytest.fixture(scope="session", autouse=True)
async def setup_db(tmp_path_factory):
    os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test.db"
    engine = create_async_engine(os.environ["DATABASE_URL"])
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

@pytest.fixture
async def client():
    async with AsyncClient(app=app, base_url="http://test") as c:
        yield c
```

```python
# backend/app/tests/test_auth.py
import pytest

@pytest.mark.asyncio
async def test_auth_endpoints_exist(client):
    r = await client.post("/api/v1/auth/challenge", json={"address": "TEST"})
    assert r.status_code in (200, 400)
```

```python
# backend/app/tests/test_projects.py
import pytest

@pytest.mark.asyncio
async def test_projects_requires_auth(client):
    r = await client.get("/api/v1/projects")
    assert r.status_code == 401
```

```python
# backend/app/tests/test_unsubscribe.py
import pytest

@pytest.mark.asyncio
async def test_unsubscribe_requires_params(client):
    r = await client.get("/api/v1/subscribers/unsubscribe")
    assert r.status_code in (400, 422)
```

```dockerfile
# frontend/Dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* .npmrc* ./
RUN npm ci || yarn || pnpm i

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
EXPOSE 3000
CMD ["npm", "run", "start"]
```

```json
// frontend/package.json
{
  "name": "perma-press-frontend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start -p 3000"
  },
  "dependencies": {
    "next": "15.0.0-canary",
    "react": "19.0.0-rc",
    "react-dom": "19.0.0-rc",
    "zod": "^3.23.8",
    "tailwindcss": "^3.4.7",
    "framer-motion": "^11.2.10",
    "lucide-react": "^0.451.0",
    "clsx": "^2.1.1"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "@types/node": "^20.12.12",
    "@types/react": "^18.3.3"
  }
}
```

```js
// frontend/postcss.config.mjs
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

```ts
// frontend/tailwind.config.ts
import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#05060a", soft: "#0b0d14" },
        fg: { DEFAULT: "#e6e9ef", muted: "#8a90a2" },
        neon: {
          blue: "#6ae4ff",
          purple: "#b388ff",
          pink: "#ff7ac6",
          green: "#4dffb5",
          yellow: "#ffe36a"
        },
      },
      boxShadow: {
        neon: "0 0 20px rgba(106, 228, 255, 0.35)",
        "neon-strong": "0 0 40px rgba(106, 228, 255, 0.5)",
        "neon-purple": "0 0 24px rgba(179, 136, 255, 0.4)"
      },
      backdropBlur: { xs: "2px" },
      backgroundImage: {
        "radial-neon": "radial-gradient(1000px 600px at 10% -10%, rgba(106, 228, 255, 0.15) 0%, rgba(0,0,0,0) 70%), radial-gradient(800px 500px at 100% 10%, rgba(179, 136, 255, 0.12) 0%, rgba(0,0,0,0) 70%)",
        grid: "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)"
      },
      backgroundSize: { grid: "32px 32px" },
      keyframes: {
        "gradient-pan": { "0%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" }, "100%": { backgroundPosition: "0% 50%" } }
      },
      animation: { "gradient-pan": "gradient-pan 12s ease infinite" }
    },
  },
  plugins: [],
} satisfies Config;
```

```json
// frontend/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "es2022"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "allowJs": false,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "jsx": "preserve",
    "types": ["node"],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"]
}
```

```js
// frontend/next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: '10mb' },
  },
};
export default nextConfig;
```

```env
# frontend/.env.example
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

```css
/* frontend/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { --radius: 12px; }
html, body, :root { height: 100%; }

body {
  @apply bg-bg text-fg antialiased;
  background-image: radial-gradient(1000px 600px at 10% -10%, rgba(106,228,255,0.15) 0%, rgba(0,0,0,0) 70%), radial-gradient(800px 500px at 100% 10%, rgba(179,136,255,0.12) 0%, rgba(0,0,0,0) 70%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px);
  background-size: auto, auto, 32px 32px, 32px 32px;
  background-attachment: fixed;
}

.noise {
  pointer-events: none;
  position: fixed; inset: 0;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' opacity='0.04' width='100%25' height='100%25'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.glass {
  @apply bg-bg/40 backdrop-blur-md border border-white/10 rounded-xl;
}
.neon-border {
  border: 1px solid rgba(106, 228, 255, 0.2);
  box-shadow: inset 0 0 12px rgba(106, 228, 255, 0.08), 0 0 12px rgba(179, 136, 255, 0.08);
}
a { @apply text-neon-blue; }

*::-webkit-scrollbar { width: 8px; height: 8px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 8px; }
*::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.22); }

.btn { @apply px-4 py-2 rounded-lg transition-all duration-200; }
.btn-neon { @apply btn bg-gradient-to-r from-neon-blue/20 via-neon-purple/20 to-neon-pink/20 text-fg; box-shadow: 0 0 12px rgba(106,228,255,0.25);}
.btn-neon:hover { filter: brightness(1.1); box-shadow: 0 0 20px rgba(106,228,255,0.35); }

.card { @apply glass neon-border p-4; }
kbd { @apply px-2 py-1 rounded-md border border-white/10 bg-white/5 text-xs; }
```

```tsx
// frontend/app/layout.tsx
import "./globals.css";
import FuturisticShell from "@/components/FuturisticShell";
import { Inter, Orbitron } from "next/font/google";
import { ToastProvider } from "@/components/Toaster";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const orbitron = Orbitron({ subsets: ["latin"], variable: "--font-orbitron" });

export const metadata = {
  title: "Perma-Press",
  description: "Autonomous permaweb newsletter",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${orbitron.variable}`}>
      <body>
        <ToastProvider>
          <FuturisticShell>{children}</FuturisticShell>
        </ToastProvider>
      </body>
    </html>
  );
}
```

```tsx
// frontend/app/page.tsx
"use client";
import Link from "next/link";
import NeonButton from "@/components/NeonButton";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="relative py-24">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          className="absolute -top-24 -left-24 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle at center, rgba(106,228,255,0.2), transparent 60%)" }}
          animate={{ x: [0, 20, 0], y: [0, 10, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-12 right-12 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle at center, rgba(179,136,255,0.18), transparent 60%)" }}
          animate={{ x: [0, -16, 0], y: [0, -12, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div className="max-w-5xl mx-auto text-center space-y-6">
        <h1 className="text-4xl md:text-6xl font-semibold leading-tight">
          Autonomous Newsletters <span className="text-neon-blue">on the Permaweb</span>
        </h1>
        <p className="text-fg-muted text-lg md:text-xl">
          Drop content. Your AO agent reads, synthesizes, curates, and publishes to Arweave forever — in your style.
        </p>
        <div className="flex items-center gap-3 justify-center">
          <Link href="/(auth)/login">
            <NeonButton glow="green">Connect Wallet</NeonButton>
          </Link>
          <Link href="/projects">
            <NeonButton glow="purple">Go to Dashboard</NeonButton>
          </Link>
        </div>
        <div className="text-xs text-fg-muted">Built with AO • APUS • RANDAO • AR.IO</div>
      </div>
    </div>
  );
}
```

```ts
// frontend/app/api/auth/set/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { access_token, refresh_token } = await req.json();
  const res = NextResponse.json({ ok: true });
  if (access_token) {
    res.cookies.set("pp_access", access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60,
    });
  }
  if (refresh_token) {
    res.cookies.set("pp_refresh", refresh_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return res;
}
```

```ts
// frontend/app/api/auth/clear/route.ts
import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("pp_access", "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set("pp_refresh", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
```

```ts
// frontend/app/api/sse/[projectId]/route.ts
import { NextRequest } from "next/server";
import { authHeadersFromCookies } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export async function GET(req: NextRequest, { params }: { params: { projectId: string } }) {
  const headers = new Headers({ ...authHeadersFromCookies() });
  const backendRes = await fetch(`${API_URL}/api/v1/projects/${params.projectId}/events`, {
    headers,
    cache: "no-store",
  });

  if (!backendRes.ok || !backendRes.body) {
    return new Response("Failed to connect SSE", { status: 502 });
  }
  return new Response(backendRes.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
```

```tsx
// frontend/app/(auth)/layout.tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="glass neon-border w-full max-w-lg p-6">{children}</div>
    </div>
  );
}
```

```tsx
// frontend/app/(auth)/login/page.tsx
"use client";
import { useState } from "react";
import { getArConnect, signLogin } from "@/lib/arconnect";
import { backend } from "@/lib/api";
import NeonButton from "@/components/NeonButton";

export default function LoginPage() {
  const [status, setStatus] = useState<string>("");

  const login = async () => {
    try {
      const arc = await getArConnect();
      const address = await arc.getActiveAddress();
      const publicKey = await arc.getActivePublicKey();
      const chal = await backend("/api/v1/auth/challenge", { method: "POST" as any, body: { address } });
      const nonce = chal.nonce;
      const signature = await signLogin(arc, nonce);
      const tokens = await backend("/api/v1/auth/verify", { method: "POST" as any, body: { address, public_key: publicKey, signature, nonce } });
      await fetch("/api/auth/set", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tokens) });
      localStorage.setItem("token", tokens.access_token);
      if (tokens.refresh_token) localStorage.setItem("refresh_token", tokens.refresh_token);
      location.href = "/projects";
    } catch (e: any) {
      setStatus("Login failed: " + (e?.message || "Unknown error"));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Connect wallet</h1>
      <p className="text-sm text-fg-muted mt-1">Authenticate with ArConnect to access your autonomous permaweb agent.</p>
      <div className="mt-6"><NeonButton glow="purple" onClick={login}>Connect ArConnect</NeonButton></div>
      {status && <p className="mt-3 text-sm text-red-400">{status}</p>}
    </div>
  );
}
```

```tsx
// frontend/app/(dashboard)/layout.tsx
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
```

```tsx
// frontend/app/(dashboard)/projects/page.tsx
import Image from "next/image";
import Link from "next/link";
import { apiFetch } from "@/lib/backend";
import { createProjectAction } from "@/lib/actions";

export const revalidate = 30;
export const dynamic = "force-static";

export default async function ProjectsPage() {
  const projects = await apiFetch<any[]>("/api/v1/projects", {
    tags: ["projects"],
    revalidate: 30,
  });

  return (
    <div className="space-y-6">
      <form action={createProjectAction} className="card">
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
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.map((p) => (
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
        {projects.length === 0 && <div className="card p-8 text-center text-fg-muted">No projects yet. Create one above.</div>}
      </div>
    </div>
  );
}
```

```tsx
// frontend/app/(dashboard)/projects/[projectId]/loading.tsx
export default function Loading() {
  return (
    <div className="grid grid-cols-1 2xl:grid-cols-3 gap-4">
      <div className="card h-72" />
      <div className="card h-[520px]" />
      <div className="card h-[520px]" />
    </div>
  );
}
```

```tsx
// frontend/app/(dashboard)/projects/[projectId]/page.tsx
import { apiFetch } from "@/lib/backend";
import { Suspense } from "react";
import ProjectInteractive from "./project-interactive";

export const revalidate = 20;
export const dynamic = "force-dynamic";

async function getData(projectId: string) {
  const project = await apiFetch<any>(`/api/v1/projects/${projectId}`, {
    tags: [`project-${projectId}`],
    revalidate: 20,
  });
  const sources = await apiFetch<any[]>(`/api/v1/projects/${projectId}/sources`, {
    tags: [`project-sources-${projectId}`],
    revalidate: 20,
  });
  return { project, sources };
}

export default async function ProjectPage({ params }: { params: { projectId: string } }) {
  const { project, sources } = await getData(params.projectId);
  return (
    <Suspense fallback={<div className="card p-6">Loading…</div>}>
      <ProjectInteractive project={project} initialSources={sources} />
    </Suspense>
  );
}
```

```tsx
// frontend/app/(dashboard)/projects/[projectId]/project-interactive.tsx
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
    const res = await updateProjectAction(project.id, null, form);
    if (res?.ok) toast({ title: "Project saved", variant: "success" });
    else toast({ title: "Save failed", description: res?.message, variant: "error" });
  };

  const onAddUrl = async () => {
    if (!consent) { toast({ title: "Consent required", description: "Acknowledge permanence to proceed", variant: "error" }); return; }
    const form = new FormData();
    form.append("url", url);
    const res = await addUrlAction(project.id, null, form);
    if (res?.ok) { setUrl(""); toast({ title: "URL queued", variant: "success" }); }
    else toast({ title: "Failed to add URL", description: res?.message, variant: "error" });
  };

  const onGenerate = async () => {
    const form = new FormData();
    form.append("title", projectName || "Weekly Digest");
    form.append("subject", "Your Weekly Digest");
    if (logoUrl) form.append("logo_url", logoUrl);
    const res = await generateNewsletterAction(project.id, null, form);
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
    const res = await publishNewsletterAction(project.id, null, form);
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
```

```tsx
// frontend/app/(dashboard)/projects/[projectId]/upload/UploadClient.tsx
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
```

```tsx
// frontend/components/BulkURLModal.tsx
"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import NeonButton from "./NeonButton";
import { backend } from "@/lib/api";

export default function BulkURLModal({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any[] | null>(null);

  const submit = async () => {
    const urls = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (urls.length === 0) return;
    setBusy(true);
    try {
      const data = await backend(`/api/v1/projects/${projectId}/sources/urls/bulk`, { body: { urls } });
      setResult(data.results || []);
      (window as any).__toast?.({ title: "Bulk import queued", description: `${data.results?.length || 0} URLs processed`, variant: "success" });
    } catch (e: any) {
      (window as any).__toast?.({ title: "Bulk import failed", description: e?.message || "Unknown error", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <NeonButton glow="pink" onClick={() => setOpen(true)}>Bulk URLs</NeonButton>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass neon-border w-full max-w-2xl mx-auto mt-24 p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Bulk URL Import</h3>
                <button className="text-fg-muted hover:text-fg" onClick={() => setOpen(false)}>Close</button>
              </div>
              <textarea
                rows={10}
                className="w-full bg-transparent border border-white/10 rounded-lg p-3"
                placeholder="Paste multiple URLs (one per line)…"
                value={text} onChange={(e) => setText(e.target.value)}
              />
              <div className="flex items-center gap-2 mt-3">
                <NeonButton glow="purple" onClick={submit} disabled={busy}>{busy ? "Submitting…" : "Submit"}</NeonButton>
                <span className="text-xs text-fg-muted">Each valid URL will be queued for processing.</span>
              </div>
              {result && (
                <div className="mt-4 max-h-56 overflow-y-auto border border-white/10 rounded-lg p-2">
                  {result.map((r, i) => (
                    <div key={i} className="text-sm">
                      <span className="text-fg-muted">{r.url}</span> — <span className={r.status === "ERROR" ? "text-red-400" : "text-neon-blue"}>{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
```

```tsx
// frontend/components/CommandPalette.tsx
"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Action = { id: string; label: string; run: () => void; hint?: string };

export default function CommandPalette({ actions }: { actions: Action[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 opacity-75 hover:opacity-100">
        <button onClick={() => setOpen(true)} className="glass neon-border px-3 py-2 text-sm" title="Command Palette (⌘K)">⌘K Command</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="glass neon-border w-full max-w-xl mx-auto mt-28 p-3">
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a command..." className="w-full bg-transparent outline-none p-3 border-b border-white/10" />
              <div className="max-h-[50vh] overflow-y-auto">
                {filtered.map((a) => (
                  <button key={a.id} onClick={() => { a.run(); setOpen(false); setQ(""); }} className="w-full text-left px-3 py-2 hover:bg-white/5 rounded-md transition flex items-center justify-between">
                    <span>{a.label}</span>
                    {a.hint && <span className="text-xs text-fg-muted">{a.hint}</span>}
                  </button>
                ))}
                {filtered.length === 0 && <div className="p-3 text-sm text-fg-muted">No matching commands</div>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
```

```tsx
// frontend/components/FuturisticShell.tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

export default function FuturisticShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="relative min-h-screen">
      <div className="noise" />
      <header className="sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <motion.div className="h-8 w-8 rounded-lg bg-gradient-to-br from-neon-blue/40 to-neon-purple/40 border border-white/10" animate={{ rotate: [0, 3, -3, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
            <span className="font-semibold tracking-widest">Perma‑Press</span>
          </Link>
          <nav className="glass neon-border px-2 py-1 rounded-lg text-sm hidden md:flex">
            <Link href="/projects" className={`px-3 py-1 rounded-md ${pathname?.startsWith("/projects") ? "bg-white/10" : "hover:bg-white/5"}`}>Projects</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-7xl px-4 py-8 text-sm text-fg-muted">Built on AO + Arweave • Autonomous Agents • Permanent Web</footer>
    </div>
  );
}
```

```tsx
// frontend/components/GlassCard.tsx
import { clsx } from "clsx";

export default function GlassCard({ children, className, as: As = "div" }: { children: React.ReactNode; className?: string; as?: any; }) {
  return <As className={clsx("card", className)}>{children}</As>;
}
```

```tsx
// frontend/components/Icon.tsx
import * as Icons from "lucide-react";
export function Icon({ name, className }: { name: keyof typeof Icons; className?: string }) {
  const Lucide = Icons[name] as any;
  return Lucide ? <Lucide className={className} /> : null;
}
```

```tsx
// frontend/components/LogoUploader.tsx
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
```

```tsx
// frontend/components/NeonButton.tsx
"use client";
import { motion } from "framer-motion";
import { clsx } from "clsx";

export default function NeonButton({
  children,
  className,
  onClick,
  glow = "blue",
  disabled = false,
  type = "button",
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  glow?: "blue" | "purple" | "pink" | "green" | "yellow";
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) {
  const glowShadow =
    glow === "purple"
      ? "shadow-[0_0_24px_rgba(179,136,255,.35)]"
      : glow === "pink"
      ? "shadow-[0_0_24px_rgba(255,122,198,.35)]"
      : glow === "green"
      ? "shadow-[0_0_24px_rgba(77,255,181,.35)]"
      : glow === "yellow"
      ? "shadow-[0_0_24px_rgba(255,227,106,.35)]"
      : "shadow-neon";

  return (
    <motion.button
      type={type}
      whileTap={{ scale: 0.98 }}
      whileHover={{ y: -1 }}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "relative btn-neon rounded-xl px-4 py-2 border border-white/10",
        glowShadow,
        disabled && "opacity-60 cursor-not-allowed",
        className
      )}
    >
      <span className="relative z-10">{children}</span>
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-xl bg-gradient-to-r from-neon-blue/10 via-neon-purple/10 to-neon-pink/10"
        animate={{ opacity: [0.45, 0.8, 0.45] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.button>
  );
}
```

```tsx
// frontend/components/ProcessedViewer.tsx
"use client";
import { useEffect, useState } from "react";
import { backend } from "@/lib/api";

type Processed = {
  id: string;
  source_id: string;
  content_type: string;
  data: string;
  created_at: string;
};

export default function ProcessedViewer({ sourceId }: { sourceId: string | null }) {
  const [items, setItems] = useState<Processed[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!sourceId) return;
      setLoading(true);
      try {
        const data = await backend(`/api/v1/projects/sources/${sourceId}/processed`, { method: "GET" as any });
        setItems(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sourceId]);

  if (!sourceId) {
    return <div className="text-sm text-fg-muted">Select a source to view processed content.</div>;
  }

  return (
    <div>
      {loading && <div className="text-sm text-fg-muted">Loading…</div>}
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.id} className="border border-white/10 rounded p-2">
            <div className="text-xs text-fg-muted">{it.content_type} • {new Date(it.created_at).toLocaleString()}</div>
            <pre className="whitespace-pre-wrap text-sm">{it.data}</pre>
          </li>
        ))}
        {items.length === 0 && !loading && <li className="text-sm text-fg-muted">No processed content yet.</li>}
      </ul>
    </div>
  );
}
```

```tsx
// frontend/components/SectionHeader.tsx
export default function SectionHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        <h2 className="text-xl font-semibold tracking-wide">{title}</h2>
        {subtitle && <p className="text-sm text-fg-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
```

```tsx
// frontend/components/Shimmer.tsx
export function Shimmer({ className }: { className?: string }) {
  return <div className={`relative overflow-hidden rounded-lg ${className || ""}`}>
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-gradient-pan" />
    <div className="h-full w-full bg-white/5" />
  </div>;
}
```

```tsx
// frontend/components/SourceList.tsx
"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { backend } from "@/lib/api";
import NeonButton from "./NeonButton";

type Source = {
  id: string;
  source_type: string;
  original_location: string;
  status: string;
  created_at: string;
};

const STATUS = ["UPLOADED", "PROCESSING", "PROCESSED", "FAILED"];

export default function SourceList({ projectId, onSelect }: { projectId: string; onSelect: (sourceId: string) => void }) {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await backend(`/api/v1/projects/${projectId}/sources`, { method: "GET" as any });
      setSources(data);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    (window as any).__updateSourceStatus = (sourceId: string, newStatus: string) => {
      setSources((prev) => prev.map((s) => (s.id === sourceId ? { ...s, status: newStatus } : s)));
    };
  }, []);

  const filtered = useMemo(() => {
    let s = sources;
    if (q) s = s.filter((x) => x.original_location.toLowerCase().includes(q.toLowerCase()));
    if (status) s = s.filter((x) => x.status === status);
    return s;
  }, [sources, q, status]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    STATUS.forEach((st) => (c[st] = 0));
    for (const s of sources) c[s.status] = (c[s.status] || 0) + 1;
    return c;
  }, [sources]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <input className="flex-1 bg-transparent border border-white/10 rounded-lg px-3 py-2" placeholder="Search URLs/filenames…" value={q} onChange={(e)=>setQ(e.target.value)} />
        <select className="bg-transparent border border-white/10 rounded-lg px-3 py-2" value={status} onChange={(e)=>setStatus(e.target.value)}>
          <option value="">All</option>
          {STATUS.map((st) => <option className="bg-bg" key={st} value={st}>{st}</option>)}
        </select>
        <NeonButton onClick={load} glow="blue">{loading ? "Refreshing…" : "Refresh"}</NeonButton>
      </div>
      <div className="text-xs text-fg-muted mb-2">
        {STATUS.map((st, i) => (
          <span key={st} className="mr-3">{st}: <span className="text-fg">{counts[st] || 0}</span>{i < STATUS.length - 1 ? " •" : ""}</span>
        ))}
      </div>
      <ul className="space-y-2 max-h-[360px] overflow-auto">
        {filtered.map((s) => (
          <li key={s.id} className={`border border-white/10 rounded-lg p-2 hover:bg-white/5 cursor-pointer ${s.status === "PROCESSED" ? "shadow-[0_0_12px_rgba(77,255,181,.12)]" : s.status === "PROCESSING" ? "shadow-[0_0_12px_rgba(106,228,255,.12)]" : ""}`} onClick={() => onSelect(s.id)}>
            <div className="flex items-center justify-between">
              <div className="text-sm truncate max-w-[70%]">{s.original_location}</div>
              <div className="text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10">{s.status}</div>
            </div>
            <div className="text-xs text-fg-muted">{s.source_type} • {new Date(s.created_at).toLocaleString()}</div>
          </li>
        ))}
        {filtered.length === 0 && <li className="text-sm text-fg-muted p-4">No sources match.</li>}
      </ul>
    </div>
  );
}
```

```tsx
// frontend/components/Subscribers.tsx
"use client";
import { useEffect, useState } from "react";
import { backend } from "@/lib/api";

type Subscriber = {
  id: string;
  email: string;
  status: string;
  created_at: string;
};

export default function Subscribers({ projectId, newsletterId }: { projectId: string; newsletterId: string | null }) {
  const [subs, setSubs] = useState<Subscriber[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await backend(`/api/v1/projects/${projectId}/subscribers`, { method: "GET" as any });
      setSubs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [projectId]);

  const add = async () => {
    await backend(`/api/v1/projects/${projectId}/subscribers`, { body: { email } });
    setEmail("");
    load();
  };

  const send = async () => {
    if (!newsletterId) return;
    setSending(true);
    setResult(null);
    try {
      const res = await backend(`/api/v1/projects/${projectId}/send/${newsletterId}`, { body: {} });
      setResult(`Sent ${res.sent} of ${res.total}`);
    } catch {
      setResult("Send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border rounded p-3 border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">Subscribers</h3>
        <button className="text-sm underline" onClick={load} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
      </div>
      <div className="flex gap-2 mb-3">
        <input className="bg-transparent border border-white/10 rounded-lg px-3 py-2 flex-1" placeholder="email@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
        <button className="px-3 py-2 bg-gray-800 text-white rounded" onClick={add} disabled={!email}>Add</button>
      </div>
      <ul className="space-y-2 max-h-[240px] overflow-auto">
        {subs.map(s => (
          <li key={s.id} className="border border-white/10 p-2 rounded text-sm">
            <div>{s.email}</div>
            <div className="text-xs text-fg-muted">{s.status} • {new Date(s.created_at).toLocaleString()}</div>
          </li>
        ))}
        {subs.length === 0 && <li className="text-sm text-fg-muted">No subscribers yet.</li>}
      </ul>
      <div className="mt-3">
        <button className="px-3 py-2 bg-emerald-600 text-white rounded disabled:opacity-50" onClick={send} disabled={!newsletterId || sending}>
          {sending ? "Sending..." : "Send Latest Newsletter"}
        </button>
        {result && <div className="text-sm mt-2">{result}</div>}
      </div>
    </div>
  );
}
```

```tsx
// frontend/components/Toaster.tsx
"use client";
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Toast = { id: string; title: string; description?: string; variant?: "default" | "success" | "error" };

const ToastCtx = createContext<{ push: (t: Omit<Toast, "id">) => void } | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [{ id, ...t }, ...prev].slice(0, 6));
    setTimeout(() => dismiss(id), 4000);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => { (window as any).__toast = push; }, [push]);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 w-[320px] pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} className={`pointer-events-auto glass neon-border p-3 ${t.variant === "success" ? "shadow-[0_0_24px_rgba(77,255,181,.25)]" : t.variant === "error" ? "shadow-[0_0_24px_rgba(255,122,122,.25)]" : "shadow-neon"}`}>
              <div className="font-medium">{t.title}</div>
              {t.description && <div className="text-sm text-fg-muted">{t.description}</div>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export function toast(t: Omit<Toast, "id">) {
  const fn = (window as any).__toast as (t: Omit<Toast, "id">) => void;
  if (fn) fn(t);
}
```

```ts
// frontend/lib/actions.ts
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
    return { ok: true };
  } catch (e: any) { return { ok: false, message: e.message || "Failed to create" }; }
}

export async function updateProjectAction(projectId: string, prev: any, formData: FormData) {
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

export async function addUrlAction(projectId: string, prev: any, formData: FormData) {
  const url = String(formData.get("url") || "");
  if (!url) return { ok: false, message: "URL required" };
  try {
    await apiFetch(`/api/v1/projects/${projectId}/sources/url`, { method: "POST", body: { url } });
    revalidateTag(`project-sources-${projectId}`);
    revalidatePath(`/projects/${projectId}`);
    return { ok: true };
  } catch (e: any) { return { ok: false, message: e.message || "Failed to add URL" }; }
}

export async function generateNewsletterAction(projectId: string, prev: any, formData: FormData) {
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

export async function publishNewsletterAction(projectId: string, prev: any, formData: FormData) {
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
```

```ts
// frontend/lib/api.ts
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
```

```ts
// frontend/lib/arconnect.ts
export interface ArConnect {
  getActiveAddress(): Promise<string>;
  getActivePublicKey(): Promise<string>;
  signMessage(message: string, options?: any): Promise<string>;
  connect(permissions: string[]): Promise<void>;
}

export async function getArConnect(): Promise<ArConnect> {
  const w = window as any;
  if (!w.arweaveWallet) throw new Error("ArConnect not found. Install ArConnect.");
  await w.arweaveWallet.connect(["ACCESS_ADDRESS", "ACCESS_PUBLIC_KEY", "SIGNATURE"]);
  return w.arweaveWallet as ArConnect;
}

export async function signLogin(arc: ArConnect, nonce: string): Promise<string> {
  const message = `Perma-Press Login:${nonce}`;
  const sig = await (arc as any).signMessage(message, { hashAlgorithm: "SHA-256" });
  return sig;
}
```

```ts
// frontend/lib/auth.ts
"use server";
import { cookies } from "next/headers";

export function getAccessTokenFromCookies(): string | null {
  const cookieStore = cookies();
  const t = cookieStore.get("pp_access")?.value || null;
  return t;
}

export function authHeadersFromCookies(): HeadersInit {
  const token = getAccessTokenFromCookies();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
```

```ts
// frontend/lib/backend.ts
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
  const initHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers || {}),
    ...authHeadersFromCookies(),
  };
  const nextOpt: any = {};
  if (opts.tags) nextOpt.tags = opts.tags;
  if (opts.revalidate !== undefined) nextOpt.revalidate = opts.revalidate;

  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method || "GET",
    headers: initHeaders,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: opts.revalidate === false ? "no-store" : "force-cache",
    next: nextOpt,
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(msg || res.statusText);
  }
  return res.json() as Promise<T>;
}
```

