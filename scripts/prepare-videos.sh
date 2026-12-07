#!/usr/bin/env bash
# Usage: ./scripts/prepare-videos.sh input.mp4 01
# Makes a scroll-friendly clip: 1080p max, no audio, a keyframe every frame (instant seeking).
set -e
ffmpeg -y -i "$1" -an -vf "scale='min(1920,iw)':-2,fps=24" \
  -c:v libx264 -preset slow -crf 24 -g 1 -pix_fmt yuv420p -movflags +faststart \
  "public/videos/stages/$2.mp4"
