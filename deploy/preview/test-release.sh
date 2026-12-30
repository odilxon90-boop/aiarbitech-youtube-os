#!/usr/bin/env bash
# Run from the repo root after building the frontend in clone-preview mode.
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
export HOME="$tmp"
base="$tmp/creator-ai-preview"
mkdir "$base"
cp deploy/preview/{activate.sh,serve.mjs,verify.mjs} "$base"
sha=$(git rev-parse HEAD)
tar -cz -C frontend dist/index.html dist/assets | bash "$base/activate.sh" "$sha"
test -s "$base/current/index.html"
first=$(readlink "$base/current")
if tar -cz -C frontend dist/index.html | bash "$base/activate.sh" "$sha" 2>"$tmp/negative.log"; then
  echo 'Missing assets did not block release' >&2
  exit 1
fi
test "$(readlink "$base/current")" = "$first"
echo "PASS rejected incomplete release without changing current"
tar -cz -C frontend dist/index.html dist/assets | bash "$base/activate.sh" "$sha"
test "$(readlink "$base/current")" != "$first"
test -s "$first/index.html"
node "$base/verify.mjs" "$base/current"
echo 'PASS replacement and preserved previous release'
