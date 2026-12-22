#!/usr/bin/env bash
# Original ABYSS concept art, rendered into small offline H.264 scene loops.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/video
# Oscillating camera and subtle light/shadow movement; no rapid flashing.
for scene in corridor organism dock; do
  case "$scene" in
    corridor) brightness='-0.045+0.035*sin(2*PI*t/8)'; x='iw/2-iw/zoom/2+12*sin(2*PI*on/160)'; y='ih/2-ih/zoom/2+7*cos(2*PI*on/160)' ;;
    organism) brightness='-0.01+0.035*sin(2*PI*t/8)'; x='iw/2-iw/zoom/2+17*sin(2*PI*on/160)'; y='ih/2-ih/zoom/2+11*cos(2*PI*on/160)' ;;
    dock) brightness='-0.035+0.02*sin(2*PI*t/8)'; x='iw/2-iw/zoom/2+10*sin(2*PI*on/160)'; y='ih/2-ih/zoom/2+12*cos(2*PI*on/160)' ;;
  esac
  ffmpeg -hide_banner -loglevel error -y -i "assets/img/$scene.jpg" -vf "scale=1920:-2,zoompan=z='1.075+0.035*sin(2*PI*on/160)':x='$x':y='$y':d=160:s=960x540:fps=20,eq=brightness='$brightness':eval=frame,format=yuv420p" -t 8 -an -c:v libx264 -preset fast -crf 26 -profile:v baseline -level 3.1 -movflags +faststart -threads 2 "assets/video/$scene.mp4"
done
