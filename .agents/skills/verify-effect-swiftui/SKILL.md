---
name: verify-effect-swiftui
description: Verifies Effect DevTools messages against live model state and real SwiftUI windows. Use for starter counter, notebook navigation, and renderer changes on macOS.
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

Use macOS 15+, Xcode, Node 24, and the pinned Bun. Doctor checks the tools and GUI permissions. Each default drive starts its own loopback DevTools server and Debug app. It dispatches the app's messages over MCP, checks the live model with `get_state`, and reads the changed button or note text from the app's macOS accessibility tree. It does not click controls or request foreground focus. Real windows still open.

Use `"$run" counter-click` only when a native input check is requested. This separate smoke test presses the counter button once without DevTools. A dispatch pass alone does not prove button wiring. Leave port 47831 unused during the offline reader check; no sync service or widget registration is needed.

## Evidence and cleanup

Each drive prints its evidence directory. Set `EVIDENCE_DIR` to an existing absolute directory to keep evidence outside the system temp directory. Inspect the before/after window PNGs and `run.log`; notebook also captures `queue.png`. Report the failed step on a nonzero exit. A process ID or a build alone does not prove a working window.

The exit trap stops the app and any DevTools server it started and removes the temporary project and build. It keeps evidence, checkout dependencies, and Xcode package caches. On a UI failure it also attempts a window capture and accessibility tree. To inspect a run in progress, use `.agents/skills/verify-effect-swiftui/scripts/ax.swift tree PID` with its printed PID.
