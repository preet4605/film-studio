#!/usr/bin/env bash
# Download a Remotion cloud-render artifact into remotion/out/cloud/<run-id>/.
# Usage: bash tools/cloud-render/fetch_remotion.sh <run-id>
set -euo pipefail

RUN_ID="${1:?usage: fetch_remotion.sh <run-id>}"
if [[ ! "$RUN_ID" =~ ^[0-9]+$ ]]; then
  echo "invalid run-id '$RUN_ID' (must be numeric)" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
GH_REPO="preet4605/reel-render"
OUT_DIR="$ROOT/remotion/out/cloud/$RUN_ID"

mkdir -p "$OUT_DIR"
gh run download "$RUN_ID" -R "$GH_REPO" -D "$OUT_DIR"
echo "Downloaded to: remotion/out/cloud/$RUN_ID"
find "$OUT_DIR" -maxdepth 3 -type f | sort
