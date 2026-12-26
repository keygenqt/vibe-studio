#!/bin/bash

# Cut a release: regenerate the changelog for the tag, commit it, tag
# and push — the tag push triggers the release workflow. Versions are
# bumped by hand before the run; the script checks every version
# carrier and both lockfiles against the tag.

source "$(dirname "$0")/common.sh"
setup_root

# usage: release.sh --tag v0.0.2
TAG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --tag) TAG="$2"; shift 2 ;;
    *) print_pretty "Unknown flag: $1" "error"; exit 1 ;;
  esac
done

if [ -z "$TAG" ]; then
  print_pretty "Usage: release.sh --tag v0.0.2" "error"
  exit 1
fi

# the tag feeds the workflow trigger and the cliff tag_pattern —
# a tag they miss would silently build nothing
if ! echo "$TAG" | grep -qE '^v[0-9]+\.[0-9]+\.[0-9]+$'; then
  print_pretty "Tag '$TAG' must match v<major>.<minor>.<patch>" "error"
  exit 1
fi

# every version carrier must match the tag — the artifacts are named
# by the bundle version; the locks are synced by npm i / cargo check
VERSION="${TAG#v}"
VERSION_FILES=(
  "package.json"
  "src-tauri/tauri.conf.json"
  "src-tauri/Cargo.toml"
  "crates/core/Cargo.toml"
  "crates/cluster/Cargo.toml"
  "crates/states/Cargo.toml"
)
print_pretty "Check versions against $TAG..." "info"
BAD=0
for file in "${VERSION_FILES[@]}"; do
  grep -Eq "\"version\": \"$VERSION\"|^version = \"$VERSION\"" "$file" || {
    print_pretty "  $file does not carry version $VERSION" "error"
    BAD=1
  }
done
grep -A1 '"name": "vibe-studio"' package-lock.json | grep -q "\"version\": \"$VERSION\"" || {
  print_pretty "  package-lock.json is stale — run npm i" "error"
  BAD=1
}
for name in vibe-studio studio-core studio-cluster studio-states; do
  grep -A1 "^name = \"$name\"$" Cargo.lock | grep -q "^version = \"$VERSION\"$" || {
    print_pretty "  Cargo.lock is stale for '$name' — run cargo check" "error"
    BAD=1
  }
done
if [ "$BAD" -ne 0 ]; then
  print_pretty "Versions do not match the tag $TAG — bump, sync the locks, commit" "error"
  exit 1
fi

# uncommitted changes would sweep into the changelog commit
if [ -n "$(git status --porcelain)" ]; then
  print_pretty "Working tree is not clean — commit first" "error"
  exit 1
fi

# a local tag makes git-cliff treat the history as released —
# the changelog body comes out empty; drop it before regenerating
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null 2>&1; then
  print_pretty "Drop the local tag $TAG..." "info"
  git tag -d "$TAG"
fi

print_pretty "Regenerate the changelog..." "info"
git cliff --unreleased --tag "$TAG" -o CHANGELOG.md

# the changelog may be unchanged — commit only when it is not
if [ -n "$(git status --porcelain CHANGELOG.md)" ]; then
  git add CHANGELOG.md
  git commit -m "docs: regenerate the changelog body"
else
  print_pretty "Changelog is up to date" "info"
fi

print_pretty "Tag $TAG..." "info"
git tag -a "$TAG" -m "Vibe Studio ${TAG#v}"

print_pretty "Push the branch and the tag..." "info"
git push origin HEAD

# an existing remote tag is a re-release: delete and push fresh —
# the workflow reruns and the draft assets are replaced by name
if git ls-remote --tags origin "refs/tags/$TAG" | grep -q "$TAG"; then
  print_pretty "Replace the remote tag $TAG..." "info"
  git push origin ":refs/tags/$TAG"
fi
git push origin "$TAG"

print_pretty "Done: the release workflow runs on the tag push" "success"
