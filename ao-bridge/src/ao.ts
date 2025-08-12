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