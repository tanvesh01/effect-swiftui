#!/bin/bash
set -eu -o pipefail
cd "$(dirname "$0")/../../../.."
root=$PWD
ax=$root/.agents/skills/verify-effect-swiftui/scripts/ax.swift
doctor() {
    sw_vers
    test "$(sw_vers -productVersion | cut -d. -f1)" -ge 15
    xcodebuild -version
    xcrun --sdk macosx --show-sdk-path
    bun --version
    node --version
    "$ax" doctor
}
case ${1:-} in
    doctor) doctor; exit ;;
    counter|notebook|counter-click) journey=$1 ;;
    *) echo 'Usage: run.sh doctor | counter | notebook | counter-click' >&2; exit 64 ;;
esac
out=$(mktemp -d "${EVIDENCE_DIR:-${TMPDIR:-/tmp}}/$journey.XXXXXX")
echo "Evidence: $out"
exec > >(tee "$out/run.log") 2>&1
tmp=$(mktemp -d)
app= server=
cleanup() {
    if [[ $? != 0 && -n $app ]]; then
        "$ax" tree "$app" > "$out/failure-tree.txt" || :
        "$ax" shot "$app" "$out/failure.png" || :
    fi
    if [[ -n $app ]]; then kill "$app" 2>/dev/null || :; fi
    if [[ -n $server ]]; then kill "$server" 2>/dev/null || :; wait "$server" || :; fi
    rm -rf "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
doctor
bun install --frozen-lockfile --ignore-scripts
if [[ $journey != notebook ]]; then
    (cd "$tmp" && bun "$root/scripts/init.ts" VerifyCounter --no-open)
    xcodebuild -quiet -project "$tmp/VerifyCounter/VerifyCounter.xcodeproj" -scheme VerifyCounter \
        -destination "platform=macOS,arch=$(uname -m)" -derivedDataPath "$tmp/build" CODE_SIGN_IDENTITY=- build
    product=VerifyCounter; before='Count: 0'
else
    xcodebuild -quiet -project Apple/TravelNotebook.xcodeproj -scheme TravelNotebook -configuration Debug \
        -destination "platform=macOS,arch=$(uname -m)" -derivedDataPath "$tmp/build" \
        CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM='' build
    # Reading a seeded note works offline. Never connect this build to a user's trip server.
    if lsof -nP -iTCP:47831 -sTCP:LISTEN; then echo 'Notebook needs port 47831 unused for offline verification.' >&2; exit 1; fi
    product=TravelNotebook; before='Trip planner'
fi
unset VERIFY_DEVTOOLS_PORT
if [[ $journey != counter-click ]]; then
    node_modules/.bin/effect-ui-devtools --dispatch --port 0 > "$out/devtools.log" 2>&1 &
    server=$!
    for ((i=0; i<100; i++)); do
        port=$(lsof -nP -a -p "$server" -iTCP -sTCP:LISTEN -Fn | sed -n 's/^n127\.0\.0\.1://p' || :)
        [[ -z $port ]] || break
        kill -0 "$server"; sleep 0.1
    done
    : "${port:?No isolated loopback listener; see devtools.log}"
    export VERIFY_DEVTOOLS_PORT=$port
fi
app=$("$ax" launch "$tmp/build/Build/Products/Debug/$product.app")
echo "Launched PID $app"
"$ax" wait "$app" AXButton "$before"
"$ax" shot "$app" "$out/before.png"
if [[ $journey == counter-click ]]; then
    "$ax" press "$app" AXButton 'Count: 0'
    "$ax" wait "$app" AXButton 'Count: 1'
else
    node "${ax%/*}/dispatch.mjs" "$journey" "$port" "$app" "$out"
fi
"$ax" shot "$app" "$out/after.png"
echo "PASS: $journey"
