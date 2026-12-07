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

## Before you open a pull request

```sh
bun run check               # type-check
bun run check:consistency   # version pins in README, quickstart, AGENTS.md, and starter match package.json
bun run test                # adapter tests, fixture bundles, and Swift tests
```

`bun run test:windows` drives the counter, Travel Notebook, and Work Brief windows. Run it from a macOS terminal with Accessibility permission. First install the Work Brief backend:

```sh
bun install --cwd apps/work-brief/backend --frozen-lockfile --ignore-scripts
```

To run [Work Brief](apps/work-brief) on its own, use `bun run work-brief` (Node.js 22.19+). This example embeds an existing SwiftUI screen. Its data stays in `.build/work-brief-home` by default.

For performance measurements, see the [renderer and event benchmarks](benchmarks/README.md). For binding coverage, see the [SwiftUI API inventory](research/swiftui-catalog.md).

Keep each pull request to one change. Describe how you verified it; for UI changes, add a screenshot or short clip. If you change generated wire models, run `bun run generate:style` and `bun run generate:chrome` and commit the output.

## Releases

Maintainers release by changing `version` in `package.json` on `main`. The same pull request must update the version pins in `README.md`, `docs/docs/quickstart.mdx`, and `AGENTS.md`; CI fails if they differ.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
