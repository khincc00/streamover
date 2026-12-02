"""Timing per adegan dari rekaman voice user (assets/vo.wav).

Batas kalimat diambil dari jeda yang terdeteksi ffmpeg silencedetect
(noise=-40dB, d=0.25s). Voice tidak diubah; video hanya menggeser voice
sebesar VO_OFFSET detik supaya hook visual sempat tampil dulu.

Output:
  script/timing.json   dipakai src/scene.html dan scripts/mix_audio.py
  script/captions.srt  subtitle berdasarkan timing audio asli (+offset)
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VO_OFFSET = 0.8      # detik sebelum voice mulai
TOTAL = 50.0         # durasi video target
CUT_LEAD = 0.3       # potongan visual muncul sedikit sebelum kalimat

# (adegan, frasa, mulai, selesai) dalam detik di file voice asli.
PHRASES = [
    (1, "Live TikTok kamu masih polos begini?", 0.00, 1.91),
    (1, "Penonton juga bingung mau ngapain.", 2.35, 3.65),
    (2, "Kenalin, Streamover.", 4.19, 5.54),
    (2, "Satu panel, semua overlay live kamu.", 5.88, 8.28),
    (3, "Chat penonton tampil keren,", 8.92, 10.21),
    (3, "tinggal pilih dari belasan template.", 10.67, 12.26),
    (4, "Ada yang kirim gift, follow, atau share?", 12.81, 14.79),
    (4, "Alert-nya langsung muncul.", 15.26, 16.31),
    (5, "Komentar penonton juga bisa dibacakan pakai suara.", 17.07, 19.52),
    # Adegan 6 tidak punya jeda di tengah; dibagi menurut jumlah karakter.
    (6, "Putar lagu dari Spotify, YT Music, atau Apple Music, lengkap dengan lirik.", 20.32, 24.40),
    (6, "Penonton bisa request lagu langsung dari chat.", 24.40, 26.97),
    (7, "Pasang running text, dan mainkan soundboard kapan saja.", 27.81, 30.21),
    (8, "Suara kamu otomatis jadi caption di layar.", 30.95, 32.73),
    (9, "Papan skor top gifter dan top tap bikin penonton makin semangat.", 33.62, 36.85),
    (10, "Semuanya jalan di komputer kamu sendiri.", 37.51, 39.08),
    (10, "Datamu tetap milikmu.", 39.60, 40.79),
    (11, "Streamover.", 41.42, 41.95),
    (11, "Bikin live kamu naik level.", 42.31, 43.53),
    (11, "Coba sekarang!", 43.93, 44.42),
]


def srt_time(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def main():
    phrases = [
        {"scene": s, "text": txt, "start": round(a + VO_OFFSET, 3), "end": round(b + VO_OFFSET, 3)}
        for s, txt, a, b in PHRASES
    ]
    scenes = []
    for n in range(1, 12):
        own = [p for p in phrases if p["scene"] == n]
        start = 0.0 if n == 1 else round(own[0]["start"] - CUT_LEAD, 3)
        scenes.append({"scene": n, "start": start, "vo_start": own[0]["start"], "vo_end": own[-1]["end"]})
    for i, sc in enumerate(scenes):
        sc["end"] = scenes[i + 1]["start"] if i + 1 < len(scenes) else TOTAL

    data = {"fps": 30, "total": TOTAL, "vo_offset": VO_OFFSET, "scenes": scenes, "phrases": phrases}
    (ROOT / "script" / "timing.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")

    lines = []
    for i, p in enumerate(phrases, 1):
        lines += [str(i), f"{srt_time(p['start'])} --> {srt_time(p['end'] + 0.15)}", p["text"], ""]
    (ROOT / "script" / "captions.srt").write_text("\n".join(lines))

    for sc in scenes:
        print(f"Adegan {sc['scene']:>2}: {sc['start']:6.2f} - {sc['end']:6.2f}s  (voice {sc['vo_start']:.2f}-{sc['vo_end']:.2f})")


if __name__ == "__main__":
    main()
