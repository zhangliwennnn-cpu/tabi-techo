#!/usr/bin/env bash
# Builds the site for GitHub Pages (served from /<repo>/) and force-pushes dist/
# to the gh-pages branch. Usage: npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."
remote_url="$(git remote get-url origin)"
repo="$(basename -s .git "$remote_url")"
if [[ "$repo" == *.github.io ]]; then base="/"; else base="/$repo/"; fi

BASE_PATH="$base" npm run build

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
# Copy without macOS AppleDouble files (created on exFAT volumes)
rsync -a --exclude '._*' --exclude '.DS_Store' dist/ "$tmp/"
touch "$tmp/.nojekyll"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$OLDPWD" config user.name)" -c user.email="$(git -C "$OLDPWD" config user.email)" \
  commit -q -m "Deploy $(git -C "$OLDPWD" rev-parse --short HEAD)"
git push -q -f "$remote_url" gh-pages
echo "Deployed to gh-pages (base $base)"
