<!--
Draft for a pinned issue. Not created automatically.
To publish: create a new issue with the title and body below, then pin it (Issue → Pin issue).
-->

Title: Try the 10-minute quickstart and tell me what broke

---

I want the first ten minutes with Effect SwiftUI to just work. If you have a Mac, please try it and tell me where it went wrong, even if you fixed it yourself.

### Try it

You need macOS 15+, Xcode, and Bun 1.3.14.

```sh
bunx --package effect-swiftui@0.8.5 effect-swiftui-init MyApp
```

Xcode opens the new project. Select **My Mac** or an **iPhone simulator**, press **Run**, and click **Count: 0**. Then change the label in `MyApp/src/App.ts` and run again.

Full guide: https://tanvesh01.github.io/effect-swiftui/docs/quickstart

### Tell me

Reply here with:

- How far you got, and how long it took.
- The step that failed or confused you.
- macOS, Xcode (`xcodebuild -version`), and Bun (`bun --version`) versions.
- The command and its log, if something failed.

"It worked" replies are useful too. For a clear, reproducible bug, open a [bug report](https://github.com/tanvesh01/effect-swiftui/issues/new?template=bug_report.yml) instead, and link it here.
