#!/usr/bin/env bash
# The destination is a dedicated staging account. A separate read-only Node process serves current/.
set -euo pipefail
umask 027
base="$HOME/creator-ai-preview"
[[ "${1:-}" =~ ^[a-f0-9]{40}$ ]] || exit 2
mkdir -p "$base/releases"
exec 9>"$base/.deploy.lock"
flock -n 9
release=$(mktemp -d "$base/releases/$1.XXXXXXXX")
tar -xz --no-same-owner --no-same-permissions -C "$release"
node "$base/verify.mjs" "$release/dist"
link="$base/next-$(basename "$release")"
ln -s "$release/dist" "$link"
mv -Tf "$link" "$base/current"
