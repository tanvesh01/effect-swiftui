# Volume study

Tap **−** at the left edge or **+** at the right edge of the illustration to move between four volume levels. The buttons do not change device audio volume.

On a Mac with Xcode 26 and Bun 1.3.14, run `sh examples/volume/prepare.sh` from this checkout. Open the printed Xcode project, select an iOS 26+ simulator, and press Run. The `glass` button style uses native Liquid Glass on iOS 26 and falls back to a bordered button on earlier versions. Preparation packs the checkout tools and the [Voyage example adapter](../lottie-adapter). It does not install the unreleased commands from npm.

## How it plays

[App.ts](App.ts) reads each marker's start frame and duration from the JSON. Effect owns the target level and direction. A tap selects the one-shot between adjacent levels; lowering swaps the frame endpoints. The native completion event selects the target level's loop. Buttons cannot interrupt a transition or move past levels 1 and 4. No timer, polling, manual frame clock, or dotLottie state machine drives the animation.

PR #107's prototype exposed `source`, `play` and a completion event. It fixed the size at 254 × 304 points and played the entire animation once. The example adds `fromFrame`, `toFrame` and `loop` for segment playback. Set `fullBleed: true` to fill the screen behind the status bar and home indicator without stretching the art. Set it to `false` to fit the animation inside its parent frame, as in the boarding-pass guide.

The adapter accepts JSON text. It does not load `.lottie` archives, resolve marker names, execute `StateMachine3`, or route clicks to animation layers. The app uses real SwiftUI buttons. The npm tools come from the checkout; the starter resolves the released Swift view runtime. No Swift core override is necessary for a view.

## Artwork and compatibility

[Interactive volume animation](https://lottiefiles.com/free-animation/interactive-volume-animation-Z0EQuJsxDp) by **LanaNguyen**. The artwork in `Volume.json` and the captures is distributed under the [Lottie Simple License](ASSET-LICENSE.txt). The [original JSON](https://assets-v2.lottiefiles.com/a/257dca27-01b0-40e4-9e09-f51254a19355/Z0EQuJsxDp.json) has SHA-256 `d3f2397a2ae304e60d8570bb39953c4d6e8efc1bec4c8451fe1ef1d453619a9e`. It contains seven markers, eight top-level layers, and no external images.

The portrait adaptation removes the original horizontal masks, meter and artwork buttons. It centers the boy on a 660 × 1440 canvas and enlarges only the background layers. The character's proportions, animation keyframes and seven playback markers stay unchanged. To reproduce it from the original download:

```sh
jq -cf examples/volume/portrait.jq /tmp/volume.json > examples/volume/Volume.json
```

## Simulator build and capture

Verified on iPhone 17, iOS 26.2, Xcode 26.3 (17C529). Substitute your simulator's UDID. AXe 2.2.0 taps the SF Symbol buttons by their accessibility labels.

```sh
export PATH=$HOME/.bun/bin:$PATH DEVELOPER_DIR=/Applications/Xcode_26.3.app/Contents/Developer
sim=D18AEBA4-AA0A-4B2B-8C8B-090D6A3EB677
xcrun simctl boot "$sim"
xcrun simctl bootstatus booted -b
xcrun simctl status_bar booted override --time 9:41
bun scripts/native-codegen.ts examples/lottie-adapter
sh examples/volume/prepare.sh >/tmp/volume-prepare.log
project=$(tail -1 /tmp/volume-prepare.log)
xcodebuild -project "$project" -scheme Volume -configuration Debug -destination "platform=iOS Simulator,id=$sim,arch=arm64" -derivedDataPath /tmp/volume-build CODE_SIGNING_ALLOWED=NO build
xcrun simctl install booted /tmp/volume-build/Build/Products/Debug-iphonesimulator/Volume.app
xcrun simctl launch booted com.example.Volume
out=$HOME/VolumePortrait; mkdir -p "$out"; sleep 1
xcrun simctl io booted screenshot "$out/volume.png"
xcrun simctl io booted recordVideo --codec=h264 --force "$out/roundtrip.mov" >/tmp/glass-record.log 2>&1 & rec=$!
until grep -q 'Recording started' /tmp/glass-record.log; do sleep 0.1; done
sleep 0.8
for label in Raise Raise Raise Lower Lower Lower; do /tmp/axe/axe tap --label "$label volume" --udid "$sim"; sleep 1.1; done
sleep 0.5; kill -INT "$rec"; wait "$rec"
```
