#!/usr/bin/env bash
# Full side-by-side 3D. Use --sample for three one-second extracts without sound.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
export LP_NUM_THREADS="${LP_NUM_THREADS:-5}"
cd "$work"
case "${1:-}" in
  --sample)
    node "$here/pictures.cjs" --sample
    extra=(-an)
    output="$here/Maelstrom-II-sample.mp4"
    ;;
  "")
    node "$here/pictures.cjs"
    audio="${MAELSTROM_AUDIO:-$here/../dist/second-orbit.mp3}"
    extra=(-i "$audio" -f ffmetadata -i "$here/chapters.txt" -map 0:v:0 -map 1:a:0
           -map_metadata 2 -map_chapters 2 -c:a aac -b:a 256k -t 90)
    output="$here/Maelstrom-II-3D-SBS.mp4"
    ;;
  *) echo 'Usage: bash render.sh [--sample]' >&2;exit 2;;
esac
python3 "$here/project.py" | ffmpeg -nostdin -n -hide_banner -loglevel warning -stats \
  -f rawvideo -pixel_format rgba -video_size 2560x720 -framerate 60 -i pipe:0 \
  "${extra[@]}" -vf "vflip,scale=out_color_matrix=bt709:flags=bicubic,format=yuv420p,setsar=1" \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -threads 4 \
  -preset veryfast -crf 16 -maxrate 30M -bufsize 45M -profile:v high -level:v 5.0 \
  -x264-params "keyint=180:min-keyint=40:frame-packing=3" -force_key_frames 0,30,60 \
  -metadata:s:v:0 stereo_mode=left_right -movflags +faststart "$output"
printf 'Created %s\n' "$output"
