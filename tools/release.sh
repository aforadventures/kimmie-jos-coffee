#!/bin/sh
# Release the beta to Mom: copy the beta's app files over the live ones.
# index.html and manifest.webmanifest stay separate (they carry the Beta name); edit both if their content changes.
# Bump CACHE in sw.js after releasing so phones pick up the new files.
set -e
cd "$(dirname "$0")/.."
for d in css js data assets fonts; do rm -rf "$d"; cp -r "beta/$d" "$d"; done
echo "Released beta → live. Now bump CACHE in sw.js, test, commit and push."
