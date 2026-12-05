import "effect-swiftui/runtime"
import * as UiSchema from "@effect/ui/UiSchema"
import * as Schema from "effect/Schema"
import { component, start } from "effect-swiftui"
import { WindowChrome, WindowToolbar } from "effect-swiftui/window"

const Message = UiSchema.TaggedEnum({ ClickedPlay: {}, ToggledToolbar: {} })
const Player = component({ name: "Player", message: Message,
  model: Schema.Struct({ playing: Schema.Boolean, hidden: Schema.Boolean })
}).make({
  init: () => ({ playing: false, hidden: false }),
  update: {
    ClickedPlay: ({ model }) => ({ ...model, playing: !model.playing }),
    ToggledToolbar: ({ model }) => ({ ...model, hidden: !model.hidden })
  },
  view: (h, model) => WindowChrome<typeof Message.Type>({
    title: model.playing ? "Now playing" : "Library", showsTitle: !model.playing,
    toolbarStyle: model.playing ? "unifiedCompact" : "expanded",
    visibility: model.hidden ? "hidden" : "visible", backgroundVisibility: model.playing ? "hidden" : "visible"
  }).children(WindowToolbar<typeof Message.Type>("player", [
    { id: "library", placement: "navigation", content: h.label.prop("value", "Albums") },
    { id: "track", placement: "principal", content: h.label.prop("value", "Night Train") },
    { id: "play", placement: "primaryAction", content: h.button.prop("title", model.playing ? "Pause" : "Play").on("press", Message.ClickedPlay()) },
    { id: "format", showsByDefault: false, content: h.label.prop("value", "Stereo") }
  ]).children(h.stack.prop("style", { padding: 24, spacing: 10 }).children(
    h.label.prop("value", model.playing ? "Playing Night Train" : "Playback paused"),
    h.button.prop("title", model.hidden ? "Show toolbar" : "Hide toolbar").on("press", Message.ToggledToolbar())
  )))
})
start(Player, {})
