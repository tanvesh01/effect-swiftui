# Call Swift Algorithms from Effect

`UniquePorts` keeps the first occurrence of each port in a list. The adapter calls Apple's `uniqued()` and returns the result to an Effect. It does not create a view.

| Adapter author | App developer |
| --- | --- |
| Declare input and output in [native-service.ts](native-service.ts). Set `effectSwiftUI.kind` to `service` and `module` to the Swift product name. | Install the adapter as a direct dependency. Run `bun run effect-swiftui-prepare` and rebuild the app. |
| Write the [Swift function](Sources/PortAlgorithms/UniquePorts.swift) once. Run `bun scripts/native-codegen.ts examples/algorithms-adapter` from the checkout and pack the generated files with `Package.swift` and `Sources`. | Import the generated function in TypeScript. Use the result in a command, or handle a failure through Effect's error channel. No Swift wrapper per app. |

```ts
import { Effect } from "effect"
import { UniquePorts } from "unique-ports-adapter"

const ports = Effect.gen(function*() {
  const { ports } = yield* UniquePorts({ visits: ["Cove", "Harbor", "Cove"] })
  return ports // ["Cove", "Harbor"]
})
```

**Try the unreleased runtime:** Follow the [local packing steps](../lottie-adapter/README.md#try-it-from-this-checkout), substituting `examples/algorithms-adapter` and `unique-ports-adapter-0.0.0.tgz` for the Lottie adapter. Skip the animation asset. The published Swift 0.8.0 package lacks `NativeServiceRegistration`. Until a matching release exists, open the starter in an Xcode workspace and add this checkout as a local package named `effect-swiftui` to override the remote dependency. No change to `Host.swift` is required.

**Contract:** One service operation per adapter. Input and output are records of required strings, booleans, finite numbers and dense arrays of those types (including arrays of arrays). Use strings for identifiers that must preserve arbitrary integer precision. Calls return one result; Swift errors become `Error` failures. Interrupting the calling fiber or closing the surface cancels the Swift task. Swift cancellation is cooperative: the adapter must stop its own external work. A late result is discarded. Services do not stream events, pass native object references or run without an Effect SwiftUI runtime. Keep blocking work off the main actor.
