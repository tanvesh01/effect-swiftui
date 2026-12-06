# Create a starter

Generate a SwiftUI app with `effect-swiftui-init` and run it on My Mac.

## Sub-features

- Scaffold an Xcode project with its TypeScript entry point and dependencies.
- Build the untouched project and open the app.

## How to get to it (user POV)

Run `effect-swiftui-init MyApp`, select My Mac in Xcode, and press Run.

## Driving it with run.sh

Preconditions: Xcode and Bun can resolve the pinned Swift and npm packages.

Run `scripts/run.sh counter` from the skill directory. It runs the checkout's initializer with `--no-open` in a new directory and builds that project with `xcodebuild`. The new app must expose `Count: 0`.

## Gotchas

The generated project uses the release pins. A successful starter build does not test unpublished renderer changes.
