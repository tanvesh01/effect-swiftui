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
    "$ax" doctor
}
case ${1:-} in
    doctor) doctor; exit ;;
    counter|notebook) journey=$1 ;;
    *) echo 'Usage: run.sh doctor | counter | notebook' >&2; exit 64 ;;
esac
out=$(mktemp -d "${EVIDENCE_DIR:-${TMPDIR:-/tmp}}/$journey.XXXXXX")
echo "Evidence: $out"
exec > >(tee "$out/run.log") 2>&1
tmp=$(mktemp -d)
app=
cleanup() {
    if [[ $? != 0 && -n $app ]]; then
        "$ax" tree "$app" > "$out/failure-tree.txt" || :
        "$ax" shot "$app" "$out/failure.png" || :
    fi
    if [[ -n $app ]]; then kill "$app" 2>/dev/null || :; fi
    rm -rf "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
doctor
if [[ $journey == counter ]]; then
    (cd "$tmp" && bun "$root/scripts/init.ts" VerifyCounter --no-open)
    xcodebuild -quiet -project "$tmp/VerifyCounter/VerifyCounter.xcodeproj" -scheme VerifyCounter \
        -destination "platform=macOS,arch=$(uname -m)" -derivedDataPath "$tmp/build" CODE_SIGN_IDENTITY=- build
    app=$("$ax" launch "$tmp/build/Build/Products/Debug/VerifyCounter.app")
    before='Count: 0'; button=$before; role=AXButton; after='Count: 1'
else
    bun install --frozen-lockfile --ignore-scripts
    xcodebuild -quiet -project Apple/TravelNotebook.xcodeproj -scheme TravelNotebook -configuration Debug \
        -destination "platform=macOS,arch=$(uname -m)" -derivedDataPath "$tmp/build" \
        CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM='' build
    # Reading a seeded note works offline. Never connect this build to a user's trip server.
    if lsof -nP -iTCP:47831 -sTCP:LISTEN; then echo 'Notebook needs port 47831 unused for offline verification.' >&2; exit 1; fi
    app=$("$ax" launch "$tmp/build/Build/Products/Debug/TravelNotebook.app")
    before='Trip planner'; button='A reply from the rifugio'; role=AXStaticText; after='Ask which nights still have two bunks together.'
fi
echo "Launched PID $app"
"$ax" wait "$app" AXButton "$before"
"$ax" shot "$app" "$out/before.png"
if [[ $journey == notebook ]]; then
    "$ax" press "$app" AXButton 'Postcards from Naples'
    "$ax" wait "$app" AXStaticText 'I still have the paper bag from that first sfogliatella.'
    "$ax" shot "$app" "$out/queue.png"
fi
"$ax" press "$app" AXButton "$button"
"$ax" wait "$app" "$role" "$after"
"$ax" shot "$app" "$out/after.png"
echo "PASS: $journey"
