import "effect-swiftui/runtime"
import { component, start } from "effect-swiftui"
import * as Schema from "effect/Schema"
import * as UiSchema from "effect/ui/UiSchema"
import { Voyage } from "voyage-adapter"
import animation from "./Volume.json"

const source = JSON.stringify(animation)
const markers = new Map(animation.markers.map(m => [m.cm, [m.tm, m.tm + m.dr] as const]))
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
    const step = (delta: number, symbol: string, label: string) => h.button.prop("accessibilityLabel", label)
      .prop("buttonStyle", "glass").prop("buttonBorderShape", "circle").prop("controlSize", "large")
      .prop("disabled", !loop || level + delta < 1 || level + delta > 4)
      .on("press", Message.Step({ delta })).children(
        h.symbolImage.prop("systemName", symbol).prop("style", { width: 20, height: 20 }))
    return h.stack.prop("style", { spacing: 0, padding: 16, maxWidth: "fill", maxHeight: "fill",
      fill: { light: "#18181B", dark: "#18181B" } }).children(
      h.stack.prop("style", { height: 344, maxWidth: "fill" }).children(
        Voyage({ source, play: true, loop, fromFrame: direction < 0 ? last : first,
          toFrame: direction < 0 ? first : last }, event => event.finished ? Message.Finished() : undefined)),
      h.row.prop("style", { spacing: 16 }).children(
        h.spacer, step(-1, "minus", "Lower volume"), step(1, "plus", "Raise volume"), h.spacer)
    )
  }
})

start(App, {})
