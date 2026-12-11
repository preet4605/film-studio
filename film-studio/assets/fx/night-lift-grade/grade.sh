#!/bin/bash
# Night lift grade (Dec 11): lifts a crushed render (luma ~12-30, 50%+ black) to a readable lights-off night (~37-56 luma, 3-20% black)
# without looking room-lit. Usage: grade.sh picture.mp4 audio out.mp4   (remake: audio = creator track, copied untouched)
C="curves=all='0/0.03 0.03/0.11 0.1/0.23 0.3/0.42 0.6/0.68 1/1',eq=saturation=0.95,noise=alls=2:allf=t"
ffmpeg -y -i "$1" -i "$2" -map 0:v -map 1:a -vf "$C" -c:v libx264 -crf 22 -preset medium -pix_fmt yuv420p -c:a copy -movflags +faststart "$3"
