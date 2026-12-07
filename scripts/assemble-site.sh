#!/usr/bin/env bash
set -euo pipefail

site_dir="${1:-site}"

if [[ -e "$site_dir" ]]; then
  printf 'Output directory already exists: %s\n' "$site_dir" >&2
  exit 1
fi

if [[ ! -d blog/public ]]; then
  printf 'Hugo output not found: blog/public\n' >&2
  exit 1
fi

mkdir -p "$site_dir/app"
rsync -a blog/public/ "$site_dir/blog/"
rsync -a --exclude='.git' app/ "$site_dir/app/"

git fetch --no-tags --depth=1 origin google-site-verification
git show FETCH_HEAD:google1b03bd30d1ed1135.html > "$site_dir/google1b03bd30d1ed1135.html"
printf '<!doctype html><meta http-equiv="refresh" content="0; url=/blog/">' > "$site_dir/index.html"
