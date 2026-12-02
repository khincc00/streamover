# Iklan video Streamover (50 detik)

Konsep B, "Satu Layar, Banyak Fitur". Voice dari rekaman kamu sendiri, sedangkan musik dan SFX disintesis di sini, jadi bebas hak cipta.

## Hasil

| File | Format |
|---|---|
| `output/final.mp4` | 16:9, 1920x1080, 30 fps, untuk YouTube |
| `output/final_vertical.mp4` | 9:16, 1080x1920, 30 fps, untuk TikTok, Reels, dan Shorts |
| `script/captions.srt` | Subtitle, mengikuti timing rekaman |

## Isi folder

```
assets/vo_original/   rekaman asli (jangan ditimpa)
assets/vo.wav         rekaman yang dipakai render (salinan persis, tidak diubah)
script/naskah.md      naskah per adegan
script/voiceover.txt  teks yang dibaca
script/timing.json    waktu tiap adegan dan kalimat (dari jeda di rekaman)
script/cues.json      waktu SFX, diambil dari animasi
script/captions.srt   subtitle
src/scene.html        animasi (satu file untuk 16:9 dan 9:16)
scripts/              alat render dan mixing
```

## Render ulang

Butuh Node.js dengan Playwright (Chromium), Python 3 dengan numpy, dan ffmpeg.

```bash
cd promo
python3 scripts/make_timing.py          # timing.json + captions.srt
node scripts/render.cjs h --cues        # cues.json
python3 scripts/make_audio.py           # build/music.wav + build/sfx.wav
node scripts/render.cjs h               # build/video_h.mp4
node scripts/render.cjs v               # build/video_v.mp4
scripts/mix.sh                          # build/mix.wav + output/*.mp4
```

Untuk cek satu frame tanpa render penuh: `node scripts/render.cjs h --still 12.5,30`.

## Kalau ganti voice

1. Simpan rekaman baru di `assets/vo_original/`, lalu salin ke `assets/vo.wav`.
2. Cari jeda antar kalimat: `ffmpeg -i assets/vo.wav -af silencedetect=noise=-40dB:d=0.25 -f null -`
3. Perbarui angka mulai dan selesai tiap kalimat di `PHRASES` dalam `scripts/make_timing.py`.
4. Jalankan semua langkah render ulang di atas. Animasi dan SFX otomatis mengikuti timing baru.

## Catatan mixing

- Voice tidak diubah: tanpa normalisasi, tanpa ubah pitch atau kecepatan. Voice hanya digeser 0,8 detik supaya hook visual tampil dulu.
- Musik turun otomatis (sidechain) saat voice bicara, sekitar 13 dB di bawah voice.
- Limiter hanya menjaga puncak campuran di bawah -1 dBFS.
