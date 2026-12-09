import "effect-swiftui/runtime"
import { component, start } from "effect-swiftui"
import * as Schema from "effect/Schema"
import * as UiSchema from "effect/ui/UiSchema"
import { Voyage } from "voyage-adapter"
import animation from "./Volume.json"

const source = JSON.stringify(animation)
const markers = new Map(animation.markers.map(m => [m.cm, [m.tm, m.tm + m.dr] as const]))
const color = (hex: string) => ({ light: hex, dark: hex })
const ink = color("#F7F3EF"), muted = color("#BAB5AD"), accent = color("#FCCA85")
const Message = UiSchema.TaggedEnum({ Step: { delta: Schema.Number }, Finished: {} })

const App = component({
  name: "Volume", model: Schema.Struct({ level: Schema.Number, direction: Schema.Number }), message: Message
}).make({
  init: () => ({ level: 1, direction: 0 }),
  update: {
    Step: ({ model }, { delta }) => {
      const level = model.level + delta
      return model.direction || level < 1 || level > 4 ? model : { level, direction: delta }
    },
    Finished: ({ model }) => ({ ...model, direction: 0 })
  },
  view: (h, { level, direction }) => {
    const loop = direction === 0
    const marker = loop ? `Level ${level}` : `Increase to ${direction > 0 ? level : level + 1}`
    const [first, last] = markers.get(marker)!
    const caption = (value: string) => h.label.prop("value", value).prop("monospaced", true)
      .prop("tracking", 1).prop("style", { textStyle: "caption", foreground: muted, fixedSize: true })
    const step = (delta: number, title: string) => h.button.prop("title", title)
      .prop("buttonStyle", "bordered").prop("buttonBorderShape", "capsule").prop("controlSize", "large")
      .prop("disabled", !loop || level + delta < 1 || level + delta > 4)
      .prop("style", { tint: accent, fixedSize: true }).on("press", Message.Step({ delta }))
    return h.stack.prop("style", { alignment: "leading", spacing: 12, padding: 20,
      maxWidth: "fill", maxHeight: "fill", fill: color("#161416") }).children(
      h.row.children(caption("MOTION STUDIES"), h.spacer, caption("NO. 01")), h.spacer,
      h.label.prop("value", "Volume study").prop("fontWeight", "heavy")
        .prop("style", { textStyle: "largeTitle", foreground: ink }),
      h.row.children(caption("LANANGUYEN"), h.spacer, caption("60 FPS")),
      h.stack.prop("style", { height: 344, maxWidth: "fill" }).children(
        Voyage({ source, play: true, loop, fromFrame: direction < 0 ? last : first,
          toFrame: direction < 0 ? first : last }, event => event.finished ? Message.Finished() : undefined)),
      h.row.children(caption("OUTPUT LEVEL"), h.spacer,
        h.label.prop("value", `0${level}  /  04`).prop("monospaced", true)
          .prop("style", { textStyle: "headline", foreground: accent })),
      h.spacer, h.row.children(step(-1, "−  Lower"), h.spacer, step(1, "+  Raise"))
    )
  }
})

start(App, {})
