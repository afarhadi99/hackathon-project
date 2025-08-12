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