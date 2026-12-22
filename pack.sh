#!/bin/bash

# 1. Optionally run update.sh to refresh the swagger folder (pass --update)
if [ "$1" = "--update" ]; then
    bash ./update.sh
fi

# 2. Create a temporary packaging directory
tmpdir=./temp
rm -rf "$tmpdir"
mkdir -p "$tmpdir"

# 3. Copy necessary files and directories
cp -r src "$tmpdir"/
cp -r swagger "$tmpdir"/
cp -r icons "$tmpdir"/
cp manifest.json "$tmpdir"/

# Add other required files/directories here if needed
# cp -r icons "$tmpdir"/

# 4. Create the zip package
zipname="swagger-ui-extension_$(date +%Y-%m-%d_%H%M%S).zip"
mkdir -p ./dist
if command -v powershell >/dev/null 2>&1; then
    powershell -Command "Compress-Archive -Path '$tmpdir/*' -DestinationPath './dist/$zipname' -Force"
else
    (cd "$tmpdir" && zip -r "../dist/$zipname" . >/dev/null)
fi

# 5. Clean up the temporary directory
rm -rf "$tmpdir"

echo "Packaging complete. Generated $zipname"
