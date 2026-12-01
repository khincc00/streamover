// Suara notifikasi untuk chat dan alert. Dipakai overlay OBS dan tombol "Coba suara" di panel.
// Suara bawaan dibuat dengan Web Audio (tanpa file). Suara sendiri diambil dari server lewat kunci overlay.
export const NOTIFY_SOUNDS = [
  { id: 'off', label: 'Mati' },
  { id: 'ding', label: 'Ding' },
  { id: 'pop', label: 'Pop' },
  { id: 'chime', label: 'Chime' },
  { id: 'custom', label: 'Suara sendiri' },
];

export const NOTIFY_VOLUME = { min: 0, max: 100, step: 5, default: 70 };

export function isNotifySound(id) {
  return NOTIFY_SOUNDS.some((s) => s.id === id);
}

const clampVolume = (value) => Math.min(NOTIFY_VOLUME.max, Math.max(NOTIFY_VOLUME.min, value));

let context = null;

function audioContext() {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    return context;
  } catch {
    return null;
  }
}

// Satu nada: naik cepat, lalu turun pelan.
function tone(ctx, { freq, start = 0, dur, peak, type = 'sine' }) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const BUILT_IN = {
  ding: (ctx, v) => tone(ctx, { freq: 1046, dur: 0.9, peak: 0.35 * v }),
  pop: (ctx, v) => tone(ctx, { freq: 660, dur: 0.12, peak: 0.45 * v, type: 'triangle' }),
  chime: (ctx, v) => {
    tone(ctx, { freq: 1318, dur: 0.8, peak: 0.25 * v });
    tone(ctx, { freq: 1760, start: 0.12, dur: 0.9, peak: 0.22 * v });
  },
};

// Memainkan satu notifikasi. volume 0 sampai 100. customUrl dipakai hanya untuk 'custom'.
export function playNotify(sound, volume, customUrl = '') {
  const v = clampVolume(Number(volume) || 0) / 100;
  if (!sound || sound === 'off' || v <= 0) return;
  if (sound === 'custom') {
    if (!customUrl) return;
    const audio = new Audio(customUrl);
    audio.volume = v;
    audio.play().catch(() => {});
    return;
  }
  const ctx = audioContext();
  if (ctx && BUILT_IN[sound]) BUILT_IN[sound](ctx, v);
}

// Membaca pengaturan suara dari URL overlay. slot 'chat' atau 'alert' menentukan file suara sendiri di server.
export function notifierFromParams(params, slot) {
  const sound = isNotifySound(params.get('snd')) ? params.get('snd') : 'off';
  const volume = params.has('sndvol') ? Number(params.get('sndvol')) : NOTIFY_VOLUME.default;
  let customUrl = '';
  if (sound === 'custom' && params.get('sndv')) {
    const query = new URLSearchParams();
    if (params.get('key')) query.set('key', params.get('key'));
    query.set('v', params.get('sndv'));
    customUrl = `/api/overlay-sound/${slot}?${query}`;
  }
  return () => playNotify(sound, volume, customUrl);
}
