# A schema-generated Lottie view

`voyage-adapter` is a local prototype, not a published package. Its [contract](native-view.ts) declares the view name, playback props, and `{ finished: boolean }` event. The [Swift implementation](Sources/VoyageAdapter/Voyage.swift) chooses when to emit it. Only a completed animation emits an event; interruption does not count as arrival.

## Try it from this checkout

On a Mac, start in the repository root with its Bun dependencies installed. Pack the example and the **local** tools. The released npm package does not include the new commands.

```sh
repo=$PWD
demo=$(mktemp -d)
bun scripts/native-codegen.ts examples/lottie-adapter
npm pack --ignore-scripts --pack-destination "$demo"
(cd examples/lottie-adapter && npm pack --ignore-scripts --pack-destination "$demo")
cd "$demo"
bun "$repo/scripts/init.ts" Boarding --no-open
cd Boarding
npm pkg set "dependencies.effect-swiftui=file:../effect-swiftui-0.8.0.tgz" \
  "dependencies.voyage-adapter=file:../voyage-adapter-0.0.0.tgz"
bun install --ignore-scripts
bun run effect-swiftui-prepare
curl -fsSL https://raw.githubusercontent.com/airbnb/lottie-ios/4.6.1/Tests/Samples/Boat_Loader.json -o src/Voyage.json
```

In `src/App.ts` keep the starter's imports, add the two imports below, and replace the counter with this component. Open `Boarding.xcodeproj` and run it. No edits to the Xcode project or `Host.swift` are required.

```ts
import { Voyage } from "voyage-adapter"
import boat from "./Voyage.json"

const source = JSON.stringify(boat)
const Message = UiSchema.TaggedEnum({ Reveal: {}, Finished: { finished: Schema.Boolean } })
const App = component({
  name: "App", model: Schema.Struct({ phase: Schema.String }), message: Message
}).make({
  init: () => ({ phase: "reserved" }),
  update: {
    Reveal: () => ({ phase: "playing" }),
    Finished: ({ model }, { finished }) => finished ? { phase: "ticket" } : model
  },
  view: (h, model) => h.stack.children(
    h.stack.prop("style", { width: 254, height: 304 }).children(
      Voyage({ source, play: model.phase !== "reserved", fromFrame: boat.ip, toFrame: boat.op, loop: false, fullBleed: false }, event => Message.Finished(event))),
    model.phase === "reserved"
      ? h.button.prop("title", "Reveal boarding pass").on("press", Message.Reveal())
      : h.label.prop("value", model.phase === "ticket" ? "Pier 02 · Seat 18A" : "Opening your pass…")
  )
})
start(App, {})
```

## Adapter author versus app developer

- **Author:** Provide one `native-view.ts` per package. Use `Schema.Struct` props with required string, boolean, number, or array fields. The event can be another such struct or `Schema.Boolean`. Numbers cross as finite `Double` values. Run `effect-swiftui-codegen <adapter-dir>` after editing the contract. Ship `index.ts`, `native-view.ts`, `Package.swift`, and `Sources/`, including the generated `Bindings.swift`. Codegen executes the author's TypeScript; only run it on trusted adapter source.
- **Package:** Set `effectSwiftUI.module` in `package.json` to the Swift product and module name (for example `VoyageAdapter`). The package owns its native dependencies. It is separate from the renderer: apps without this adapter do not link Lottie.
- **Consumer:** Install the packed adapter as a direct dependency. Run `effect-swiftui-prepare` from the app root after adding, updating, or removing adapters. This reads installed manifests, not adapter scripts, and rewrites the generated `EffectAppViews` package. Rebuild before using new native code. TypeScript-only screen edits do not need preparation.

This prototype targets new starters. Existing hosts can use `NativeViewRegistration` directly. For a non-UI operation, see the [Swift Algorithms service](../algorithms-adapter). Preparation does not discover transitive adapters or migrate existing Xcode projects.
