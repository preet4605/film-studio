#!/bin/bash
# One cheap review image for many shots: the Lead reads ONE PNG instead of N keyframe files.
#   contact_sheet.sh -o sheet.png [--per 3] [--cols 6] [--w 270] DIR [DIR...]
#       DIR = a folder of rendered frames (NNNN.png); takes --per evenly spaced frames from each
#   contact_sheet.sh -o sheet.png --video film.mp4 [--every 2] [--cols 6] [--w 180]
#       one frame every N seconds of a video
# Frames are sampled at the centre of equal slices (never the first/last frame only).
# Keep a sheet <= ~36 tiles: one Read of a 36-tile sheet costs about what one full-res frame does.
set -euo pipefail
OUT=""; PER=3; COLS=6; W=""; VIDEO=""; EVERY=2; DIRS=()
while [ $# -gt 0 ]; do
  case "$1" in
    -o) OUT="$2"; shift 2;;
    --per) PER="$2"; shift 2;;
    --cols) COLS="$2"; shift 2;;
    --w) W="$2"; shift 2;;
    --video) VIDEO="$2"; shift 2;;
    --every) EVERY="$2"; shift 2;;
    -h|--help) sed -n 2,9p "$0"; exit 0;;
    *) DIRS+=("$1"); shift;;
  esac
done
[ -n "$OUT" ] || { echo "contact_sheet: -o OUT.png is required" >&2; exit 2; }
if [ -n "$VIDEO" ]; then
  W="${W:-180}"; H=$(( W * 16 / 9 ))
  timeout 300 ffmpeg -v error -y -i "$VIDEO" -vf "fps=1/$EVERY,scale=$W:$H,tile=${COLS}x$(( ( $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO" | cut -d. -f1) / EVERY + COLS ) / COLS ))" -frames:v 1 "$OUT"
  echo "$OUT"; exit 0
fi
W="${W:-270}"; H=$(( W * 16 / 9 ))
FILES=()
for d in "${DIRS[@]}"; do
  mapfile -t F < <(ls "$d"/*.png 2>/dev/null | sort)
  n=${#F[@]}; [ "$n" -gt 0 ] || { echo "contact_sheet: no PNG frames in $d" >&2; continue; }
  for k in $(seq 0 $((PER - 1))); do i=$(( n * (2 * k + 1) / (2 * PER) )); FILES+=("${F[$i]}"); done
done
N=${#FILES[@]}; [ "$N" -gt 0 ] || { echo "contact_sheet: nothing to tile" >&2; exit 1; }
ARGS=(); FC=""; STACK=""; LAYOUT=""
for i in $(seq 0 $((N - 1))); do
  ARGS+=(-i "${FILES[$i]}"); FC+="[$i:v]scale=$W:$H,setsar=1[v$i];"; STACK+="[v$i]"
  LAYOUT+="$(( (i % COLS) * W ))_$(( (i / COLS) * H ))|"
done
if [ "$N" -eq 1 ]; then FC="[0:v]scale=$W:$H[out]"; else FC+="${STACK}xstack=inputs=$N:layout=${LAYOUT%|}:fill=black[out]"; fi
timeout 300 ffmpeg -v error -y "${ARGS[@]}" -filter_complex "$FC" -map "[out]" "$OUT"
echo "$OUT ($N tiles: ${#DIRS[@]} folders x $PER)"
