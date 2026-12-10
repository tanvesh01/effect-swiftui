# Effect SwiftUI

Effect UI components written in TypeScript, rendered by SwiftUI on macOS 15+ and iOS 18+.
The npm adapter lives in `src/`; the `EffectSwiftUI` Swift package lives in `Sources/`.

## Docs for agents

Read https://tanvesh01.github.io/effect-swiftui/llms.txt first. It lists every docs page as Markdown.

## Start a new app

```sh
bunx --package effect-swiftui@0.8.5 effect-swiftui-init MyApp
```

This creates `MyApp/` with `src/App.ts` and an Xcode project. Open it, select My Mac or an iPhone simulator, and press Run. Use `--no-open` to skip opening Xcode.

## Work in this repository

Use Bun 1.3.14 and Node 24. On macOS 15+ with Xcode:

```sh
bun install --frozen-lockfile --ignore-scripts
bun run check               # type-check the adapter (any OS)
bun run check:consistency   # version pins match package.json (any OS)
bun run test                # adapter tests, fixture bundles, and Swift tests (macOS)
```

When you change `version` in `package.json`, update the pins in `README.md`, `docs/docs/quickstart.mdx`, and this file.
