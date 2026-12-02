#!/usr/bin/env bash
# Gabungkan voice user + musik + SFX, lalu tempel ke video.
#   scripts/mix.sh            -> build/mix.wav, output/final.mp4, output/final_vertical.mp4
# Voice tidak diubah (tanpa normalisasi/pitch/speed): hanya digeser 0.8 s dan diubah ke 48 kHz.
# Musik di-duck (sidechain) saat voice bicara. Limiter hanya menjaga puncak campuran < -1 dBFS.
set -euo pipefail
cd "$(dirname "$0")/.."

OFFSET_MS=$(python3 -c "import json;print(int(json.load(open('script/timing.json'))['vo_offset']*1000))")
TOTAL=$(python3 -c "import json;print(json.load(open('script/timing.json'))['total'])")

ffmpeg -y -loglevel error \
  -i assets/vo.wav -i build/music.wav -i build/sfx.wav \
  -filter_complex "
    [0:a]aresample=48000,adelay=${OFFSET_MS},apad,atrim=0:${TOTAL}[vo];
    [vo]asplit=2[vo_mix][vo_key];
    [1:a]volume=0.5[mus];
    [mus][vo_key]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=350:makeup=1[duck];
    [2:a]volume=0.8[fx];
    [vo_mix][duck][fx]amix=inputs=3:normalize=0:duration=first,
      alimiter=limit=0.89:level=disabled,
      pan=stereo|c0=c0|c1=c0,aformat=sample_fmts=s16[out]" \
  -map "[out]" -t "${TOTAL}" build/mix.wav

mkdir -p output
for pair in "h:final.mp4" "v:final_vertical.mp4"; do
  fmt=${pair%%:*}; out=${pair#*:}
  if [ -f "build/video_${fmt}.mp4" ]; then
    ffmpeg -y -loglevel error -i "build/video_${fmt}.mp4" -i build/mix.wav \
      -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "output/${out}"
    echo "output/${out}"
  fi
done
