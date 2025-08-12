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