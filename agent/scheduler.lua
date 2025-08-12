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