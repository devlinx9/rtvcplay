#!/usr/bin/env bash
# Build & (optionally) install the RTVCPlay Tizen TV app.
#   ./build.sh                 -> ../dist/RTVCApp.wgt (signed if Tizen CLI is available)
#   ./build.sh install <TV_IP> -> also connects to the TV and installs/launches it
# Env: TIZEN_PROFILE = certificate profile name from Tizen Studio Certificate Manager (default: "rtvcplay")
set -euo pipefail
export PATH="$HOME/tizen-studio/tools:$HOME/tizen-studio/tools/ide/bin:$PATH"
cd "$(dirname "$0")"
PROFILE="${TIZEN_PROFILE:-rtvcplay}"
APP_ID="RtvcPlayTV.rtvcplay"
FILES=(config.xml index.html icon.png css js)

DIST="$(cd .. && pwd)/dist"   # outside the project, so old packages never end up inside a new one
rm -rf .buildResult && mkdir -p "$DIST"

if command -v tizen >/dev/null 2>&1; then
  mkdir -p .buildResult && cp -r "${FILES[@]}" .buildResult/
  rm -rf "$DIST/.pkg" && mkdir -p "$DIST/.pkg"
  tizen package -t wgt -s "$PROFILE" -o "$DIST/.pkg" -- .buildResult
  mv "$DIST"/.pkg/*.wgt "$DIST/RTVCApp.wgt"
  rm -rf .buildResult "$DIST/.pkg"
  echo "Signed package: $DIST/RTVCApp.wgt"
else
  zip -qr "$DIST/RTVCApp_unsigned.wgt" "${FILES[@]}"
  echo "Tizen CLI not found: built $DIST/RTVCApp_unsigned.wgt (must be signed before a TV will install it)."
fi

if [[ "${1:-}" == "install" ]]; then
  TV="${2:?usage: ./build.sh install <TV_IP>}"
  sdb connect "$TV"
  tizen install -n RTVCApp.wgt -- "$DIST"
  tizen run -p "$APP_ID"
fi
