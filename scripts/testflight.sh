#!/bin/bash
# Archive the iOS app and, with "upload", send it to App Store Connect for TestFlight.
# Nothing here runs by itself: "archive" only builds on this Mac, "upload" talks to Apple.
#
#   scripts/testflight.sh archive   build build/Muraja3a.xcarchive (signed for distribution)
#   scripts/testflight.sh upload    send that archive to App Store Connect
#
# Signs and uploads with an App Store Connect API key, so nobody has to be signed in to
# Xcode. The key is never kept in this repo. By default it is read from ~/dev/keys
# (AuthKey_<key id>.p8 and a file named asc-issuer-id); override with ASC_KEY_PATH,
# ASC_KEY_ID and ASC_ISSUER_ID. Needs an app record for the bundle id in App Store
# Connect. Raise ios.buildNumber
# in app.json before every upload: Apple refuses a build number it has already seen for
# the same version.
set -euo pipefail
cd "$(dirname "$0")/.."
TEAM=$(node -p "require('./app.json').expo.ios.appleTeamId")
ARCHIVE=build/Muraja3a.xcarchive

ASC_DIR="${ASC_DIR:-$HOME/dev/keys}"
ASC_KEY_PATH="${ASC_KEY_PATH:-$(ls "$ASC_DIR"/AuthKey_*.p8 2>/dev/null | head -1)}"
[ -f "$ASC_KEY_PATH" ] || { echo "No App Store Connect key found. Set ASC_KEY_PATH." >&2; exit 1; }
ASC_KEY_ID="${ASC_KEY_ID:-$(basename "$ASC_KEY_PATH" .p8 | sed 's/^AuthKey_//')}"
ASC_ISSUER_ID="${ASC_ISSUER_ID:-$(tr -d '[:space:]' < "$ASC_DIR/asc-issuer-id")}"
AUTH=(-allowProvisioningUpdates -authenticationKeyPath "$ASC_KEY_PATH"
  -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID")

case "${1:-}" in
  archive)
    npx expo prebuild -p ios --clean
    xcodebuild -workspace ios/Muraja3a.xcworkspace -scheme Muraja3a -configuration Release \
      -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
      "${AUTH[@]}" DEVELOPMENT_TEAM="$TEAM" archive
    ;;
  upload)
    mkdir -p build
    cat > build/ExportOptions.plist <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>$TEAM</string>
  <key>signingStyle</key><string>automatic</string>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PLIST
    xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportOptionsPlist build/ExportOptions.plist \
      -exportPath build/export "${AUTH[@]}"
    ;;
  *)
    echo "usage: $0 archive|upload" >&2; exit 2 ;;
esac
