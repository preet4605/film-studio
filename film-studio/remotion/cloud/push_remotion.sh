#!/usr/bin/env bash
# Stage remotion/ plus its full relative-import closure (films/, skill/) and any
# extra paths into /tmp/reel-render-remotion, then push to preet4605/reel-render.
# Usage: bash tools/cloud-render/push_remotion.sh [film-dir-or-composition-tag] [extra-path...]
set -euo pipefail

TAG="${1:-films/fake3d-demo}"
if [ "$#" -gt 0 ]; then
  shift
fi
EXTRA_PATHS=("$@")

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STAGE="${STAGE_DIR:-/tmp/reel-render-remotion}"
REPO="https://github.com/preet4605/reel-render.git"
GITC=(git -c credential.helper= -c "credential.helper=!gh auth git-credential")

cd "$ROOT"
test -d "$ROOT/remotion/src" || { echo "missing remotion/src" >&2; exit 1; }

# Resolve optional first argument if it points to a film dir or file.
SEED_PATHS=()
if [ -e "$TAG" ]; then
  SEED_PATHS+=("$TAG")
elif [ -d "films/$TAG" ]; then
  SEED_PATHS+=("films/$TAG")
fi
for p in "${EXTRA_PATHS[@]}"; do
  if [ ! -e "$p" ]; then
    echo "missing extra path: $p" >&2
    exit 1
  fi
  SEED_PATHS+=("$p")
done

if [ ! -d "$STAGE/.git" ]; then
  rm -rf "$STAGE"
  "${GITC[@]}" clone -q "$REPO" "$STAGE" 2>/dev/null || {
    mkdir -p "$STAGE"
    git -C "$STAGE" init -q -b main
    git -C "$STAGE" remote add origin "$REPO"
  }
fi

# Clean remotion/ in stage so deleted local files do not linger.
rm -rf "$STAGE/remotion"
mkdir -p "$STAGE/remotion"
tar -C "$ROOT/remotion" \
  --exclude=./node_modules \
  --exclude=./out \
  --exclude=./build \
  --exclude='*.log' \
  -cf - . | tar -C "$STAGE/remotion" -xf -

# Copy any explicitly requested directory trees (excluding build/cache/out/logs).
for p in "${SEED_PATHS[@]}"; do
  if [ -d "$p" ]; then
    mkdir -p "$STAGE/$p"
    tar -C "$ROOT/$p" \
      --exclude=./node_modules \
      --exclude=./out \
      --exclude=./build \
      --exclude=./cache \
      --exclude=./stills \
      --exclude=./renders \
      --exclude='*.log' \
      -cf - . | tar -C "$STAGE/$p" -xf -
  else
    mkdir -p "$STAGE/$(dirname "$p")"
    cp "$ROOT/$p" "$STAGE/$p"
  fi
done

# Compute relative-import closure starting from remotion/src/** and any seed files.
CLOSURE=$(node -e '
const fs = require("fs");
const path = require("path");
const root = process.cwd();
const seeds = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "node_modules" || ent.name === "out" || ent.name === "build" || ent.name === "cache") continue;
      walk(full);
    } else if (/\.(ts|tsx|mjs|js|jsx)$/.test(ent.name)) {
      seeds.push(full);
    }
  }
}

walk(path.join(root, "remotion", "src"));
for (const arg of process.argv.slice(1)) {
  const full = path.resolve(root, arg);
  if (!fs.existsSync(full)) continue;
  if (fs.statSync(full).isDirectory()) walk(full);
  else seeds.push(full);
}

const exts = ["", ".ts", ".tsx", ".mjs", ".js", ".jsx", ".json", "/index.ts", "/index.tsx", "/index.mjs", "/index.js"];
function resolveRel(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  for (const ext of exts) {
    const cand = base + ext;
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
  }
  return null;
}

const seen = new Set();
const q = [...seeds];
while (q.length) {
  const f = q.pop();
  if (seen.has(f) || !fs.existsSync(f)) continue;
  seen.add(f);
  if (!/\.(ts|tsx|mjs|js|jsx)$/.test(f)) continue;
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/(?:from|import|require)\s*\(?\s*["\x27](\.{1,2}\/[^"\x27]+)["\x27]/g)) {
    const target = resolveRel(f, m[1]);
    if (target) q.push(target);
  }
}

for (const f of [...seen].sort()) {
  const rel = path.relative(root, f);
  if (!rel.startsWith("remotion" + path.sep) && !rel.startsWith("..")) {
    console.log(rel);
  }
}
' "${SEED_PATHS[@]}")

while IFS= read -r f; do
  [ -n "$f" ] || continue
  mkdir -p "$STAGE/$(dirname "$f")"
  cp "$ROOT/$f" "$STAGE/$f"
done <<< "$CLOSURE"

printf 'node_modules/\nremotion/node_modules/\nremotion/out/\nremotion/build/\nfilms/*/cache/\nfilms/*/out/\nfilms/*/renders/\nfilms/*/frames/\n*.log\n' > "$STAGE/.gitignore"
printf '# reel-render\n\nPrivate cloud renderer for film-studio Reels, ROOT ACCESS & Remotion.\n' > "$STAGE/README.md"

cd "$STAGE"
if "${GITC[@]}" ls-remote --exit-code origin main >/dev/null 2>&1; then
  "${GITC[@]}" fetch -q origin main
  git reset -q --soft origin/main 2>/dev/null || true
  git checkout -q origin/main -- .github 2>/dev/null || true
fi

git add -A
if git diff --cached --quiet; then
  echo "nothing new to push"
else
  git -c user.name=preet4605 -c user.email=preet4605@users.noreply.github.com \
    commit -q -m "Stage Remotion ($TAG) for cloud render"
fi
"${GITC[@]}" push -q -u origin main
SHA=$(git rev-parse HEAD)
echo "PUSHED_SHA=$SHA"
git log --oneline -1
du -sh --exclude=.git .
