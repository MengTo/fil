#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export FIL_DATA="$work/data"
for f in local localFeatures mcp penImport parts/figmaPaste parts/vectorPaper parts/macLabels parts/fileLinks parts/vectorColors parts/macInteraction; do
  test -s "tests/$f.test.js"
done
test -s PenImport/portable.test.mjs
xcrun swiftc -swift-version 5 -parse-as-library macos/src/Language.swift macos/src/ChatAccess.swift macos/src/PersonalClients.swift macos/QA/ClientChecks.swift -o "$work/check"
"$work/check"
npm --prefix PenImport test
npm run check
bash macos/build.sh
node macos/QA/bundle.mjs
