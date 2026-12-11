#!/bin/bash
# full render: 4 lanes -> segments -> concat -> mux source audio (stream copy)
set -e
cd "$(dirname "$0")"
OUT=${1:-../remaster-v1.mp4}; NF=1720; L=4; W=1080; H=1920
mkdir -p /tmp/seg && rm -f /tmp/seg/*
per=$(( (NF + L - 1) / L ))
for i in $(seq 0 $((L-1))); do
  a=$((i*per)); b=$(( (i+1)*per )); [ $b -gt $NF ] && b=$NF
  ( node render_seg.mjs $a $b $W $H | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgba -s ${W}x${H} -r 30 -i - -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p /tmp/seg/s$i.mp4 ) &
done
wait
for i in $(seq 0 $((L-1))); do n=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 /tmp/seg/s$i.mp4); echo "seg $i frames $n"; done
for i in $(seq 0 $((L-1))); do echo "file '/tmp/seg/s$i.mp4'"; done > /tmp/seg/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i /tmp/seg/list.txt -c copy /tmp/seg/video.mp4
ffmpeg -loglevel error -y -i /tmp/seg/video.mp4 -i ../source/audio.m4a -map 0:v -map 1:a -c:v copy -c:a copy -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 "$OUT"
