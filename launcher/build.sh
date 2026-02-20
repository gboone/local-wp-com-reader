#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SRC="$SCRIPT_DIR/P2ReaderLauncher.swift"
CLI_OUT="$SCRIPT_DIR/p2reader"
APP_NAME="P2 Reader"
APP_OUT="$SCRIPT_DIR/${APP_NAME}.app"

echo "Building P2 Reader…"
echo ""

# ─── 1. Compile universal binary ───

echo "  Compiling arm64…"
swiftc "$SRC" -O -target arm64-apple-macosx13.0 -o "${CLI_OUT}-arm64"

echo "  Compiling x86_64…"
swiftc "$SRC" -O -target x86_64-apple-macosx13.0 -o "${CLI_OUT}-x86_64"

echo "  Creating universal binary…"
lipo -create "${CLI_OUT}-arm64" "${CLI_OUT}-x86_64" -output "$CLI_OUT"
rm "${CLI_OUT}-arm64" "${CLI_OUT}-x86_64"

echo "  ✓ CLI binary: $CLI_OUT"

# ─── 2. Build .app bundle ───

echo ""
echo "  Assembling ${APP_NAME}.app…"

rm -rf "$APP_OUT"
mkdir -p "$APP_OUT/Contents/MacOS"
mkdir -p "$APP_OUT/Contents/Resources"

# Copy binary
cp "$CLI_OUT" "$APP_OUT/Contents/MacOS/P2ReaderLauncher"

# Copy icon
if [ -f "$SCRIPT_DIR/P2Reader.icns" ]; then
    cp "$SCRIPT_DIR/P2Reader.icns" "$APP_OUT/Contents/Resources/AppIcon.icns"
fi

# Write Info.plist with embedded project path
cat > "$APP_OUT/Contents/Info.plist" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>P2ReaderLauncher</string>
    <key>CFBundleIdentifier</key>
    <string>com.p2reader.launcher</string>
    <key>CFBundleName</key>
    <string>${APP_NAME}</string>
    <key>CFBundleDisplayName</key>
    <string>${APP_NAME}</string>
    <key>CFBundleVersion</key>
    <string>1.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>LSMinimumSystemVersion</key>
    <string>13.0</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>LSUIElement</key>
    <true/>
    <key>P2ProjectDir</key>
    <string>${PROJECT_DIR}</string>
</dict>
</plist>
PLIST

# Write PkgInfo
echo -n "APPL????" > "$APP_OUT/Contents/PkgInfo"

echo "  ✓ App bundle: $APP_OUT"

echo ""
echo "Done! You can now:"
echo ""
echo "  Double-click:  ${APP_OUT}"
echo "  CLI:           ./launcher/p2reader"
echo "  CLI (prod):    ./launcher/p2reader --production"
echo ""
echo "Tip: Drag '${APP_NAME}.app' to your Dock for quick access."
