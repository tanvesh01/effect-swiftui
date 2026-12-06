---
name: verify-effect-swiftui
description: Builds and drives native macOS windows to verify the Effect SwiftUI starter counter and Travel Notebook reader. Use for scaffold, button dispatch, or notebook navigation changes.
---

# Verify Effect SwiftUI on macOS

Use a logged-in Mac, a separate checkout, and one GUI run at a time. The starter resolves published dependencies; the notebook builds this checkout. Read the [feature map](features/README.md) for the user actions and expected results.

## Doctor, launch, and drive

From the repo root, run:

```sh
run=.agents/skills/verify-effect-swiftui/scripts/run.sh
"$run" doctor
"$run" counter
"$run" notebook
```

Doctor checks macOS 15+, Xcode, the Mac SDK, Bun, Accessibility, and Screen Recording. Use the Bun version pinned in `package.json`. The drives build new apps and launch them with Launch Services; each waits for a named native control before clicking it. Leave port 47831 unused during the offline notebook run. No widget registration or sync service is needed.

## Evidence and cleanup

Each drive prints its evidence directory. Set `EVIDENCE_DIR` to an existing absolute directory to keep evidence outside the system temp directory. Inspect the before/after window PNGs and `run.log`; notebook also captures `queue.png`. Report the failed step on a nonzero exit. A process ID or a build alone does not prove a working window.

The exit trap stops the launched PID and removes the temporary project and build. It keeps evidence, checkout dependencies, and Xcode package caches. On a UI failure it also attempts a window capture and accessibility tree. To inspect a run in progress, use `.agents/skills/verify-effect-swiftui/scripts/ax.swift tree PID` with its printed PID.
