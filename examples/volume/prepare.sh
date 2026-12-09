#!/bin/sh
# Generate a fresh starter outside the checkout. No published adapter CLI required.
set -eu
example=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$example/../.." && pwd)
demo=$(mktemp -d)
cd "$repo"
bun install --frozen-lockfile --ignore-scripts
npm pack --silent --ignore-scripts --pack-destination "$demo"
(cd examples/lottie-adapter && npm pack --silent --ignore-scripts --pack-destination "$demo")
cd "$demo"
bun "$repo/scripts/init.ts" Volume --no-open
cd Volume
npm pkg set 'dependencies.effect-swiftui=file:../effect-swiftui-0.8.0.tgz' \
  'dependencies.voyage-adapter=file:../voyage-adapter-0.0.0.tgz'
bun install --ignore-scripts
bun run effect-swiftui-prepare
cp "$example/App.ts" "$example/Volume.json" src/
printf '\nINFOPLIST_KEY_UIUserInterfaceStyle = Dark\n' >> App.xcconfig
printf '%s\n' "$PWD/Volume.xcodeproj"
