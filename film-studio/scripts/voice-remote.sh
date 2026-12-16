#!/usr/bin/env bash
# voice-remote.sh — run a voice job on GitHub Actions (Kalpa / Fish Audio keys stay in repo secrets)
# and pull the result here.
#
#   voice-remote.sh <job-folder-or-job.json> <dest-folder> [--branch B] [--timeout S]
#
# The job folder holds job.json (+ script.txt for build mode); format in voice_job.py.
# Pushes voice-jobs/<id>/ to the branch, waits for voice-out/<id>/status.json, copies voice-out/<id>/* to dest.
# Exit 0 when status is ok or dry_run, 1 on job error, 2 on usage/push problems, 3 on timeout.
set -euo pipefail

REPO_URL=${VOICE_REPO_URL:-https://github.com/preet4605/film-studio.git}
BRANCH=${VOICE_BRANCH:-claude/project-thread-8m9434}
CACHE=${VOICE_REPO_CACHE:-}
TIMEOUT=900

[ $# -ge 2 ] || { sed -n '2,9p' "$0"; exit 2; }
SRC=$1; DEST=$2; shift 2
while [ $# -gt 0 ]; do
  case "$1" in
    --branch) BRANCH=$2; shift 2;;
    --timeout) TIMEOUT=$2; shift 2;;
    *) echo "unknown option $1"; exit 2;;
  esac
done
[ -f "$SRC" ] && SRC=$(dirname "$SRC")
# Dec 16: one small cache per branch. The old shared default cloned every branch of the repo (GBs) and stalled.
[ -n "$CACHE" ] || CACHE="/root/.cache/film-studio-voice-${BRANCH//\//_}"
REF="+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"
SRC=$(cd "$SRC" && pwd); mkdir -p "$DEST"; DEST=$(cd "$DEST" && pwd)
[ -f "$SRC/job.json" ] || { echo "no job.json in $SRC"; exit 2; }
ID=$(python3 -c "import json,sys,os;j=json.load(open(sys.argv[1]+'/job.json'));print(str(j.get('id') or os.path.basename(os.path.abspath(sys.argv[1]))).strip().lower())" "$SRC")
case "$ID" in *[!a-z0-9_-]*|'') echo "bad job id '$ID'"; exit 2;; esac
if grep -qiE '(api[_-]?key|secret|token)"[[:space:]]*:' "$SRC/job.json"; then echo "job.json looks like it holds a key; refusing to push"; exit 2; fi

retry() { local n=0; until "$@"; do n=$((n+1)); [ $n -ge 4 ] && return 1; sleep $((2**n)); done; }

if [ ! -d "$CACHE/.git" ]; then
  mkdir -p "$(dirname "$CACHE")"
  retry git clone -q --filter=blob:none --single-branch --branch "$BRANCH" "$REPO_URL" "$CACHE"
fi
cd "$CACHE"
retry git fetch -q origin "$REF"
if git rev-parse -q --verify "origin/$BRANCH" >/dev/null; then
  git checkout -q -B "$BRANCH" "origin/$BRANCH"
else
  echo "branch $BRANCH not on origin"; exit 2
fi

rm -rf "voice-jobs/$ID" "voice-out/$ID"
mkdir -p "voice-jobs/$ID"
cp "$SRC/job.json" "voice-jobs/$ID/"
[ -f "$SRC/script.txt" ] && cp "$SRC/script.txt" "voice-jobs/$ID/"
# stamp so re-running the same job is always a new change
python3 - "$ID" <<'PY'
import json, sys, time
p = f"voice-jobs/{sys.argv[1]}/job.json"; j = json.load(open(p, encoding="utf-8"))
j["submitted_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
open(p, "w", encoding="utf-8").write(json.dumps(j, ensure_ascii=False, indent=2) + "\n")
PY
git add -A "voice-jobs/$ID" "voice-out/$ID" 2>/dev/null || git add -A "voice-jobs/$ID"
git -c user.name="claude-voice" -c user.email="noreply@anthropic.com" commit -q -m "voice job: $ID"
JOBSHA=$(git rev-parse HEAD)
pushed=0
for i in 1 2 3 4; do
  if git push -q origin "HEAD:$BRANCH"; then pushed=1; break; fi
  git pull -q --rebase origin "$BRANCH" || true; sleep $((2**i))
done
[ $pushed = 1 ] || { echo "push failed"; exit 2; }
echo "pushed voice job $ID to $BRANCH ($JOBSHA); waiting for voice-out/$ID/status.json (timeout ${TIMEOUT}s)"

start=$(date +%s)
while :; do
  sleep 15
  git fetch -q origin "$REF" || continue
  # only accept a status written after this job's commit
  if git merge-base --is-ancestor "$JOBSHA" "origin/$BRANCH" 2>/dev/null \
     && git cat-file -e "origin/$BRANCH:voice-out/$ID/status.json" 2>/dev/null \
     && [ -n "$(git log --format=%H "$JOBSHA..origin/$BRANCH" -- "voice-out/$ID/status.json")" ]; then
    break
  fi
  now=$(date +%s)
  if [ $((now - start)) -ge "$TIMEOUT" ]; then echo "timeout waiting for $ID (check the Actions tab)"; exit 3; fi
done
git checkout -q -B "$BRANCH" "origin/$BRANCH"
mkdir -p "$DEST"
cp -r "voice-out/$ID/." "$DEST/"
python3 - "$DEST/status.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8"))
print(f"job {d.get('id')}: {d.get('status')}" + (f" — {d['error']}" if d.get("error") else ""))
print("files:", ", ".join(d.get("files", [])))
sys.exit(0 if d.get("status") in ("ok", "dry_run") else 1)
PY
