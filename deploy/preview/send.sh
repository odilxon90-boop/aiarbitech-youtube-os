#!/usr/bin/env bash
set -euo pipefail
[[ "$STAGING_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ && "$STAGING_USER" =~ ^[a-z_][a-z0-9_-]*$ ]]
[[ "$GITHUB_SHA" =~ ^[a-f0-9]{40}$ ]]
umask 077
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
printf '%s\n' "$STAGING_PRIVATE_KEY" > "$work/key"
printf '%s\n' "$STAGING_KNOWN_HOSTS" > "$work/known_hosts"
unset STAGING_PRIVATE_KEY
tar -cz -C frontend dist/index.html dist/assets|
  ssh -T -i "$work/key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o BatchMode=yes \
    -o UserKnownHostsFile="$work/known_hosts" "$STAGING_USER@$STAGING_HOST" \
    "bash creator-ai-preview/activate.sh $GITHUB_SHA"
