"""Musik latar dan SFX sintetis (bebas hak cipta), hanya numpy.

Membaca script/timing.json dan script/cues.json (dibuat oleh render.cjs --cues),
lalu menulis build/music.wav dan build/sfx.wav (48 kHz, mono, float -> 16-bit).
Voice user tidak disentuh di sini; mixing dilakukan scripts/mix.sh.
"""
import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
rng = np.random.default_rng(7)

timing = json.loads((ROOT / "script/timing.json").read_text())
cues = json.loads((ROOT / "script/cues.json").read_text())
TOTAL = timing["total"]
N = int(TOTAL * SR)
P = [p["start"] for p in timing["phrases"]]
VO_END = timing["phrases"][-1]["end"]


def t_arr(dur):
    return np.arange(int(dur * SR)) / SR


def onepole_lp(x, cutoff):
    """One-pole low-pass. cutoff can be a scalar or an array (sweep)."""
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def fft_band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X = np.fft.rfft(x)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def place(buf, snd, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(snd))
    buf[i:j] += snd[: j - i] * gain


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


# ---------------- drum + synth voices ----------------
def kick():
    t = t_arr(0.35)
    f = 48 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) + 0.15 * np.sin(ph * 2) * np.exp(-t * 30)


def snare():
    t = t_arr(0.22)
    n = fft_band(rng.standard_normal(len(t)), 900, 9000) * np.exp(-t * 18)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
    return norm(n) * 0.8 + tone * 0.4


def hat(open_=False):
    t = t_arr(0.18 if open_ else 0.05)
    n = fft_band(rng.standard_normal(len(t)), 7000, 16000)
    return norm(n) * np.exp(-t * (14 if open_ else 70))


def saw(freq, dur, detune=0.0):
    t = t_arr(dur)
    out = np.zeros_like(t)
    for d in (-detune, 0, detune):
        ph = (t * freq * (1 + d)) % 1.0
        out += 2 * ph - 1
    return out / 3


def note(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------------- music ----------------
def music():
    out = np.zeros(N)
    bpm = 120
    beat = 60 / bpm
    m0 = P[2]                      # downbeat on "Kenalin, Streamover"
    end = TOTAL - 0.2
    # Am  F  C  G   (MIDI)
    prog_roots = [45, 41, 48, 43]
    prog_chords = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]]
    K, S_, H, HO = kick(), snare(), hat(), hat(True)

    nbeats = int((end - m0) / beat)
    for b in range(nbeats):
        t = m0 + b * beat
        bar = b // 4
        place(out, K, t, 0.9)
        if b % 4 in (1, 3):
            place(out, S_, t, 0.45)
        place(out, H, t + beat / 2, 0.22)
        if b % 8 == 7:
            place(out, HO, t + beat / 2, 0.18)
        # bass: eighths on chord root
        root = note(prog_roots[bar % 4])
        for k in range(2):
            tt = t_arr(beat / 2 * 0.9)
            env = np.minimum(1, tt * 200) * np.exp(-tt * 5)
            bs = np.sin(2 * np.pi * root * tt) + 0.3 * np.sin(2 * np.pi * root * 2 * tt)
            place(out, np.tanh(bs * 1.6) * env, t + k * beat / 2, 0.42)

    # pad: one chord per bar, low-passed detuned saws
    bar_len = 4 * beat
    nbars = int((end - m0) / bar_len) + 1
    pad = np.zeros(N)
    for bar in range(nbars):
        t = m0 + bar * bar_len
        dur = bar_len + 0.3
        tt = t_arr(dur)
        env = np.minimum(1, tt / 0.25) * np.minimum(1, (dur - tt) / 0.3)
        ch = sum(saw(note(n), dur, 0.004) for n in prog_chords[bar % 4]) / 3
        place(pad, ch * env, t, 1.0)
    pad = fft_band(pad, 80, 1800)
    out += norm(pad) * 0.28

    # pluck arpeggio (16ths) from the chat scene on
    arp = np.zeros(N)
    a0 = timing["scenes"][2]["start"]
    step = beat / 4
    k0 = int(np.ceil((a0 - m0) / step))
    k1 = int((end - m0) / step)
    for k in range(k0, k1):
        t = m0 + k * step
        bar = int((t - m0) // bar_len)
        tones = prog_chords[bar % 4] + [prog_chords[bar % 4][0] + 12]
        f = note(tones[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] + 12)
        tt = t_arr(0.22)
        tri = 2 * np.abs(2 * ((tt * f) % 1) - 1) - 1
        place(arp, tri * np.exp(-tt * 16), t, 1.0)
    out += norm(arp) * 0.16

    # S1: no groove, only a soft drone; fade the groove out after the voice ends
    t = np.arange(N) / SR
    fade_in = np.clip((t - m0 + 0.02) / 0.02, 0, 1)
    fade_out = np.clip((TOTAL - 0.15 - t) / (TOTAL - 0.15 - (VO_END + 2.2)), 0, 1) ** 1.5
    out *= fade_in * fade_out
    return out


# ---------------- sfx ----------------
def sfx_bank():
    b = {}
    t = t_arr(0.55)
    env = np.sin(np.pi * np.clip(t / 0.55, 0, 1)) ** 2
    n = rng.standard_normal(len(t))
    b["whoosh"] = norm(onepole_lp(n, 300 + 5000 * env) * env)
    t = t_arr(0.9)
    env = np.sin(np.pi * np.clip(t / 0.9, 0, 1) * 0.5) ** 3 * np.where(t < 0.8, 1, (0.9 - t) / 0.1)
    n = rng.standard_normal(len(t))
    b["whoosh_big"] = norm(onepole_lp(n, 200 + 7000 * env) * env)
    t = t_arr(0.95)
    sw = 180 + 1300 * (t / 0.95) ** 2
    rise = np.sin(2 * np.pi * np.cumsum(sw) / SR) * 0.4 + onepole_lp(rng.standard_normal(len(t)), 500 + 6000 * t / 0.95)
    b["riser"] = norm(rise * (t / 0.95) ** 2)
    t = t_arr(1.2)
    imp = kick()
    boom = np.sin(2 * np.pi * 45 * t) * np.exp(-t * 3.5)
    crash = fft_band(rng.standard_normal(len(t)), 3000, 15000) * np.exp(-t * 3)
    b["impact"] = norm(np.pad(imp, (0, len(t) - len(imp))) + boom * 0.8 + norm(crash) * 0.35)
    t = t_arr(0.09)
    f = 900 * np.exp(-t * 18) + 300
    b["pop"] = norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40))
    t = t_arr(0.03)
    b["click"] = norm(fft_band(rng.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 200))
    b["tick"] = b["click"] * 0.6
    t = t_arr(0.6)
    b["coin"] = norm(np.sin(2 * np.pi * 988 * t) * np.exp(-t * 14) * (t < 0.08) + np.sin(2 * np.pi * 1319 * t) * np.exp(-t * 7) * (t >= 0.08))
    b["ding"] = norm(np.sin(2 * np.pi * 1568 * t) * np.exp(-t * 6) + 0.4 * np.sin(2 * np.pi * 3136 * t) * np.exp(-t * 9))
    b["ding2"] = norm(np.sin(2 * np.pi * 1760 * t) * np.exp(-t * 6) + 0.4 * np.sin(2 * np.pi * 2637 * t) * np.exp(-t * 9))
    # ba dum tss
    s = snare()
    tss = fft_band(rng.standard_normal(int(0.9 * SR)), 5000, 16000) * np.exp(-t_arr(0.9) * 4)
    bd = np.zeros(int(1.3 * SR))
    place(bd, s, 0.0, 0.8)
    place(bd, s, 0.16, 0.9)
    place(bd, kick(), 0.16, 0.6)
    place(bd, norm(tss), 0.36, 0.8)
    b["badumtss"] = norm(bd)
    t = t_arr(0.05)
    b["type"] = norm(fft_band(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 120))
    t = t_arr(0.6)
    f = 400 + 900 * (t / 0.6)
    b["rise"] = norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.6))
    lk = np.zeros(int(0.25 * SR))
    place(lk, b["click"], 0, 1)
    place(lk, b["click"], 0.09, 0.8)
    place(lk, np.sin(2 * np.pi * 220 * t_arr(0.08)) * np.exp(-t_arr(0.08) * 50), 0.09, 0.6)
    b["lock"] = norm(lk)
    t = t_arr(2.5)
    chord = sum(np.sin(2 * np.pi * note(n) * t) for n in (57, 64, 69, 72, 76)) / 5
    fin = np.zeros(len(t))
    place(fin, b["impact"], 0, 0.8)
    fin += chord * np.exp(-t * 1.4) * 0.6
    b["final"] = norm(fin)
    # crickets: groups of three chirps
    cr = np.zeros(int(3.0 * SR))
    for g in range(5):
        for k in range(3):
            tt = t_arr(0.05)
            chirp = np.sin(2 * np.pi * 4300 * tt) * np.sin(np.pi * tt / 0.05) * (0.5 + 0.5 * np.sin(2 * np.pi * 60 * tt))
            place(cr, chirp, g * 0.6 + k * 0.08, 1.0 if g % 2 == 0 else 0.7)
    b["crickets"] = norm(cr)
    return b


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def main():
    out_dir = ROOT / "build"
    out_dir.mkdir(exist_ok=True)
    m = music()
    write_wav(out_dir / "music.wav", norm(m, 0.5))

    bank = sfx_bank()
    levels = {"crickets": 0.35, "riser": 0.45, "whoosh": 0.35, "whoosh_big": 0.5, "impact": 0.6, "tick": 0.25,
              "pop": 0.35, "click": 0.3, "coin": 0.35, "ding": 0.3, "ding2": 0.3, "badumtss": 0.6, "type": 0.25,
              "rise": 0.3, "lock": 0.45, "final": 0.6}
    fx = np.zeros(N)
    for c in cues:
        place(fx, bank[c["sfx"]], c["t"], levels[c["sfx"]] * c.get("gain", 1))
    write_wav(out_dir / "sfx.wav", fx)
    print("music.wav + sfx.wav,", len(cues), "cues")


if __name__ == "__main__":
    main()
