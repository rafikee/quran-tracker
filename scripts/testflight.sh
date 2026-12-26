#!/bin/bash
# Archive the iOS app and, with "upload", send it to App Store Connect for TestFlight.
# Nothing here runs by itself: "archive" only builds on this Mac, "upload" talks to Apple.
#
#   scripts/testflight.sh archive   build build/Muraja3a.xcarchive (signed for distribution)
#   scripts/testflight.sh upload    send that archive to App Store Connect
#
# Needs Xcode signed in to the team in app.json (ios.appleTeamId) with a role that may
# upload, and an app record for the bundle id in App Store Connect. Raise ios.buildNumber
# in app.json before every upload: Apple refuses a build number it has already seen for
# the same version.
set -euo pipefail
cd "$(dirname "$0")/.."
TEAM=$(node -p "require('./app.json').expo.ios.appleTeamId")
ARCHIVE=build/Muraja3a.xcarchive

case "${1:-}" in
  archive)
    npx expo prebuild -p ios --clean
    xcodebuild -workspace ios/Muraja3a.xcworkspace -scheme Muraja3a -configuration Release \
      -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
      -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM" archive
    ;;
  upload)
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
      -exportPath build/export -allowProvisioningUpdates
    ;;
  *)
    echo "usage: $0 archive|upload" >&2; exit 2 ;;
esac
