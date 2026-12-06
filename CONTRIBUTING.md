# Contributing to Effect SwiftUI

Thanks for helping. Bug reports, docs fixes, and small focused pull requests are all welcome.

## Report a problem

Use the [bug report form](https://github.com/tanvesh01/effect-swiftui/issues/new?template=bug_report.yml). Include your macOS, Xcode, and Bun versions, the exact command, and the full log. If the [quickstart](https://tanvesh01.github.io/effect-swiftui/docs/quickstart) failed, say which step.

## Set up the repository

You need macOS 15+, Xcode (CI uses 26.3), Swift tools 6.0, Bun 1.3.14, and Node 24.

```sh
git clone https://github.com/tanvesh01/effect-swiftui.git
cd effect-swiftui
bun install --frozen-lockfile --ignore-scripts
bun run demo
```

## Layout

- `src/`: the `effect-swiftui` npm adapter (TypeScript).
- `Sources/EffectSwiftUI/`: the Swift package that renders the Effect UI tree with SwiftUI.
- `scripts/init.ts` and `scripts/starter/`: the `effect-swiftui-init` app template.
- `docs/`: the documentation site. Run `bun install` and `bun run dev` in `docs/` to preview it.
- `examples/`, `apps/`, `Apple/`: example apps such as Travel Notebook and Work Brief.

## Before you open a pull request

```sh
bun run check               # type-check
bun run check:consistency   # version pins in README, quickstart, AGENTS.md, and starter match package.json
bun run test                # adapter tests, fixture bundles, and Swift tests
```

`bun run test:windows` drives real app windows; run it from a terminal that has Accessibility permission.

Keep each pull request to one change. Describe how you verified it; for UI changes, add a screenshot or short clip. If you change generated wire models, run `bun run generate:style` and `bun run generate:chrome` and commit the output.

## Releases

Maintainers release by changing `version` in `package.json` on `main`. The same pull request must update the version pins in `README.md`, `docs/docs/quickstart.mdx`, and `AGENTS.md`; CI fails if they differ.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
