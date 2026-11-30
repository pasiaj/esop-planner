#!/bin/sh
# Copy the static tool into a checkout of the xpost site repo (served at pasiaj.com/esop-planner).
# Usage: tools/publish.sh /path/to/xpost
set -eu
dest="${1:?usage: tools/publish.sh /path/to/xpost}/nginx/www/pasiaj.com/esop-planner"
here="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$dest"
rm -f "$dest"/*.html "$dest"/*.js "$dest"/*.css
cp "$here"/*.html "$here"/*.js "$here"/*.css "$here"/start-cities.jpg "$dest"/
echo "copied to $dest ($(git -C "$here" rev-parse --short HEAD))"
