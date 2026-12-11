#!/bin/bash
# render_par.sh scene.mjs total_frames outdir [W H lanes]  -> outdir/video.mp4
set -e
SCENE=$1; N=$2; OUT=$3; W=${4:-1080}; H=${5:-1920}; K=${6:-3}
mkdir -p "$OUT"; rm -f "$OUT"/seg_*.mp4 "$OUT"/list.txt
STEP=$(( (N + K - 1) / K ))
for i in $(seq 0 $((K-1))); do
  A=$(( i * STEP )); B=$(( A + STEP )); [ $B -gt $N ] && B=$N
  /opt/node24/bin/node /root/work/qa/render_lane.mjs "$SCENE" $A $B "$OUT/seg_$i.mp4" $W $H 8 2> "$OUT/seg_$i.log" &
  echo "file 'seg_$i.mp4'" >> "$OUT/list.txt"
done
wait
ffmpeg -y -loglevel error -f concat -safe 0 -i "$OUT/list.txt" -c copy "$OUT/video.mp4"
echo RENDER_DONE
