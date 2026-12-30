#!/bin/bash
# Source-only builds use an ad-hoc signature. No developer account or keychain access.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -m)" == arm64 && "$(node -p process.arch)" == arm64 ]]
test -s dist/index.html
version=${BUILD_NUMBER:-1}
[[ "$version" =~ ^[1-9][0-9]{0,8}$ ]]
sdk="$PWD/macos/SDK/Sparkle-2.11.1"
archive="$sdk.tar.xz"
mkdir -p "$sdk" macos/build
if [[ ! -s "$archive" ]]; then
  curl -fsSL --proto '=https' --proto-redir '=https' https://github.com/sparkle-project/Sparkle/releases/download/2.11.1/Sparkle-2.11.1.tar.xz -o "$archive.tmp"
  mv "$archive.tmp" "$archive"
fi
echo "d1ab0b72bb04127d1bc3c530a65521a69399149c772d18937e4b5a18a73ade98  $archive" | shasum -a 256 -c -
tar -xf "$archive" -C "$sdk" ./Sparkle.framework ./LICENSE
codesign --verify --deep --strict "$sdk/Sparkle.framework"
dest="$PWD/macos/build/Fil.app"
stage=$(mktemp -d "$PWD/macos/build/stage.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
app="$stage/Fil.app"
res="$app/Contents/Resources"
run="$res/Runtime"
mkdir -p "$app/Contents/"{MacOS,Frameworks} "$run"/{runtime/bin,App/PenImport}
cp -R "$sdk/Sparkle.framework" "$app/Contents/Frameworks/"
cp "$sdk/LICENSE" "$res/Sparkle-License.txt"
mkdir "$stage/Fil.iconset"
xcrun swift macos/icon.swift "$stage/Fil.iconset"
iconutil -c icns "$stage/Fil.iconset" -o "$res/Fil.icns"
cp macos/Runtime.sb "$run/"
cp -R macos/Agents "$run/"
cp "$(node -p process.execPath)" "$run/runtime/bin/node"
cp -R package*.json LICENSE THIRD_PARTY_NOTICES.md licenses dist server assets plugins src "$run/App/"
cp -R PenImport/{FontKit,package*.json} "$run/App/PenImport/"
for name in convert curvetext document flow fonts geometry layout measured resources snapshot srgb typeset vector; do
  cp "PenImport/$name.mjs" "$run/App/PenImport/"
done
for dir in "$run/App" "$run/App/PenImport"; do
  npm ci --prefix "$dir" --no-audit --no-fund --ignore-scripts --omit=dev
done
plist="$app/Contents/Info.plist"
cp macos/Info.plist "$plist"
plutil -replace CFBundleVersion -string "$version" "$plist"
plutil -replace CFBundleShortVersionString -string "1.1.$version" "$plist"
if [[ -n "${UPDATE_FEED:-}${UPDATE_PUBLIC_KEY:-}" ]];then
  [[ "$UPDATE_FEED" == https://* && -n "$UPDATE_PUBLIC_KEY" ]]
  plutil -insert SUFeedURL -string "$UPDATE_FEED" "$plist"
  plutil -insert SUPublicEDKey -string "$UPDATE_PUBLIC_KEY" "$plist"
  for setting in SUEnableAutomaticChecks SUAutomaticallyUpdate SUVerifyUpdateBeforeExtraction SURequireSignedFeed SURequireFeedBundleIdentifier; do
    plutil -insert "$setting" -bool YES "$plist"
  done
fi
plutil -lint "$plist"
xcrun swiftc -swift-version 5 -parse-as-library -target arm64-apple-macos14.0 -O -DSELFCONTAINED -F "$sdk" -framework Sparkle -framework AppKit -framework WebKit -Xlinker -rpath -Xlinker @executable_path/../Frameworks macos/src/*.swift -o "$app/Contents/MacOS/Fil"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict --deep "$app"
if [[ -e "$dest" ]]; then mv "$dest" "$PWD/macos/build/previous-$(date +%s).app";fi
mv "$app" "$dest"
echo 'Verified macos/build/Fil.app'
