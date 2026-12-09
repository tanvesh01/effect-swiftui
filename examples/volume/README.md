# Volume study

Tap **Raise** or **Lower** to move between four illustrated volume levels. This controls the animation, not the device's audio volume. [Simulator recording](artifacts/volume.mp4) · [Screenshot](artifacts/volume.png).

On a Mac with Xcode and Bun 1.3.14, run `sh examples/volume/prepare.sh` from this checkout. Open the printed Xcode project, select an iPhone simulator, and press Run. Preparation packs the checkout tools and the [Voyage example adapter](../lottie-adapter). It does not install the unreleased commands from npm.

## How it plays

[App.ts](App.ts) reads each marker's start frame and duration from the JSON. Effect owns the target level and direction. A tap selects the one-shot between adjacent levels; lowering swaps the frame endpoints. The native completion event selects the target level's loop. Buttons cannot interrupt a transition or move past levels 1 and 4. No timer, polling, manual frame clock, or dotLottie state machine drives the animation.

PR #107's prototype exposed `source`, `play` and a completion event. It fixed the size at 254 × 304 points and played the entire animation once. This example extends the prototype with required `fromFrame`, `toFrame` and `loop` props. Lottie iOS 4.6.1 plays the frames in the specified order. The TypeScript caller supplies a parent frame. Existing callers must supply the new props; the boarding-pass guide shows full-clip playback.

The adapter accepts JSON text. It does not load `.lottie` archives, resolve marker names, execute `StateMachine3`, or route clicks to animation layers. The app uses real SwiftUI buttons. The npm tools come from the checkout; the starter resolves the released Swift view runtime. No Swift core override is necessary for a view.

## Artwork and compatibility

[Interactive volume animation](https://lottiefiles.com/free-animation/interactive-volume-animation-Z0EQuJsxDp) by **LanaNguyen**. The artwork in `Volume.json` and the captures is distributed under the [Lottie Simple License](ASSET-LICENSE.txt). The [original JSON](https://assets-v2.lottiefiles.com/a/257dca27-01b0-40e4-9e09-f51254a19355/Z0EQuJsxDp.json) has SHA-256 `d3f2397a2ae304e60d8570bb39953c4d6e8efc1bec4c8451fe1ef1d453619a9e`. It contains seven markers, eight top-level layers, and no external images.

Three layers share one track matte (a mask). Lottie iOS 4.6.1 pairs each matted layer with its preceding layer. With the original JSON the blue background spilled beyond the panel. The bundled adaptation places a copy of that mask before each additional consumer and updates its reference. All frames, markers and timing remain unchanged. To reproduce the adaptation from the original download:

```sh
jq -c '.layers |= (. as $layers | map(if .tp == 2 and .ind != 3 then .ind as $id | [($layers[1] + {ind: (10 + $id)}), (. + {tp: (10 + $id)})] else [.] end) | add)' /tmp/volume.json > examples/volume/Volume.json
```

## Simulator build and capture

Verified on iPhone 16, iOS 18.6, Xcode 26.3 (17C529). These were the build, launch and capture commands. Substitute your simulator's UDID. The taps use AXe 2.2.0 and coordinates in this iPhone's portrait layout.

```sh
export PATH=$HOME/.bun/bin:$PATH DEVELOPER_DIR=/Applications/Xcode_26.3.app/Contents/Developer
sim=EC3D84BC-B367-424A-90D3-6BAB13DE05E3
xcrun simctl boot "$sim"
xcrun simctl bootstatus booted -b
xcrun simctl status_bar booted override --time 9:41
bun scripts/native-codegen.ts examples/lottie-adapter
sh examples/volume/prepare.sh >/tmp/volume-prepare.log
project=$(tail -1 /tmp/volume-prepare.log)
xcodebuild -project "$project" -scheme Volume -configuration Debug -destination "platform=iOS Simulator,id=$sim,arch=arm64" -derivedDataPath /tmp/volume-build CODE_SIGNING_ALLOWED=NO build
xcrun simctl install booted /tmp/volume-build/Build/Products/Debug-iphonesimulator/Volume.app
xcrun simctl launch booted com.example.Volume
out=$HOME/VolumeStudy; mkdir -p "$out"; sleep 1
xcrun simctl io booted screenshot "$out/volume.png"
xcrun simctl io booted recordVideo --codec=h264 --force "$out/volume.mp4" >/tmp/volume-record.log 2>&1 & rec=$!
until grep -q 'Recording started' /tmp/volume-record.log; do sleep 0.1; done
sleep 1
for x in 323 323 323 72 72 72; do /tmp/axe/axe tap -x "$x" -y 773 --udid "$sim"; sleep 1.45; done
sleep 0.6; kill -INT "$rec"; wait "$rec"
```

The recording shows 1 → 2 → 3 → 4 → 3 → 2 → 1. A separate pass tapped the buttons by accessibility label and read `axe describe-ui` after every step. Raise was disabled at 4; Lower was disabled at 1. The shared MP4 is the full 12.23-second capture, converted without trimming:

```sh
ffmpeg -hide_banner -loglevel error -i /tmp/volume-media/VolumeStudy/volume.mp4 -vf 'scale=590:-2,fps=30' -c:v libx264 -crf 20 -preset fast -pix_fmt yuv420p -movflags +faststart examples/volume/artifacts/volume.mp4
```
