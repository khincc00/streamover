// Gamer Studio: satu overlay lengkap untuk streaming game (bar status, bingkai kamera, killfeed, alert besar, dan bar XP).
// Dipakai panel dan overlay gamer.html, jadi id dan warnanya sama di keduanya.
// Kata-kata alert per template ditulis dengan istilah gaming yang umum dipakai streamer.
export const GAMER_TEMPLATES = [
  {
    id: 'modern',
    label: 'Modern Minimal',
    hint: 'HUD game modern: huruf condensed, garis tipis, satu warna aksen',
    colors: ['#d7ff3f', '#ffffff', '#0c0d10'],
    words: { gift: 'SUPPORT', follow: 'WELCOME', share: 'SHARED', level: 'LEVEL UP' },
  },
  {
    id: 'prism',
    label: 'Glass Prism',
    hint: 'Kaca bening dengan garis spektrum di tepi, serpihan prisma',
    colors: ['#9fd8ff', '#c9a8ff', '#141822'],
    words: { gift: 'GIFT RECEIVED', follow: 'NEW FOLLOWER', share: 'STREAM SHARED', level: 'LEVEL UP' },
  },
  {
    id: 'pixelmin',
    label: 'Pixel Art',
    hint: 'Palet pixel terbatas, sprite permata dan bintang, gerak per frame',
    colors: ['#ffcd75', '#ef7d57', '#1a1c2c'],
    words: { gift: 'GOT A GIFT!', follow: 'NEW PLAYER', share: 'SHARED!', level: 'LEVEL UP!' },
  },
  {
    id: 'anime',
    label: 'Anime',
    hint: 'Cel-shaded: garis tinta tebal, halftone, garis kecepatan, impact frame',
    colors: ['#ff3d7f', '#ffd400', '#1b1f3b'],
    words: { gift: 'SUGOI!!', follow: 'NEW NAKAMA', share: 'SPREAD IT!', level: 'LEVEL UP!!' },
  },
  {
    id: 'quest',
    label: '16-Bit Classic',
    hint: 'Plastik konsol abu-abu, aksen empat warna tombol, kamera ala monitor CRT',
    colors: ['#e0383e', '#2f5fd0', '#c9c7d0'],
    words: { gift: 'POWER UP!', follow: 'PLAYER 2 JOINED', share: 'SHARED!', level: 'STAGE CLEAR' },
  },
];

export const DEFAULT_GAMER_TEMPLATE = 'modern';

export function isGamerTemplate(id) {
  return GAMER_TEMPLATES.some((t) => t.id === id);
}

export function gamerTemplate(id) {
  return GAMER_TEMPLATES.find((t) => t.id === id) ?? GAMER_TEMPLATES[0];
}

export const GAMER_CAM_POSITIONS = [
  { id: 'bl', label: 'Kiri bawah' },
  { id: 'br', label: 'Kanan bawah' },
  { id: 'tl', label: 'Kiri atas' },
  { id: 'tr', label: 'Kanan atas' },
  { id: 'off', label: 'Tanpa kamera' },
];

export function isGamerCamPosition(id) {
  return GAMER_CAM_POSITIONS.some((p) => p.id === id);
}

// Format kanvas overlay gabungan. Mode terpisah tidak memakai ukuran ini: setiap link seukuran bagiannya.
export const GAMER_FORMATS = [
  { id: 'landscape', label: 'Landscape 16:9', w: 1920, h: 1080 },
  { id: 'portrait', label: 'Portrait 9:16', w: 1080, h: 1920 },
  { id: 'classic', label: 'Klasik 4:3', w: 1440, h: 1080 },
];

export function gamerFormat(id) {
  return GAMER_FORMATS.find((f) => f.id === id) ?? GAMER_FORMATS[0];
}

// Font yang bisa dipilih per bagian. '' berarti font template. Semua dimuat di overlay gamer.html.
export const GAMER_FONTS = [
  { id: '', label: 'Font template' },
  { id: 'orbitron', label: 'Orbitron', css: "'Orbitron', sans-serif" },
  { id: 'rajdhani', label: 'Rajdhani', css: "'Rajdhani', sans-serif" },
  { id: 'pixel', label: 'Press Start 2P', css: "'Press Start 2P', monospace" },
  { id: 'russo', label: 'Russo One', css: "'Russo One', sans-serif" },
  { id: 'cinzel', label: 'Cinzel', css: "'Cinzel', serif" },
  { id: 'bebas', label: 'Bebas Neue', css: "'Bebas Neue', sans-serif" },
  { id: 'teko', label: 'Teko', css: "'Teko', sans-serif" },
  { id: 'bangers', label: 'Bangers', css: "'Bangers', cursive" },
  { id: 'poppins', label: 'Poppins', css: "'Poppins', sans-serif" },
  { id: 'vt323', label: 'VT323 (pixel terminal)', css: "'VT323', monospace" },
  { id: 'silkscreen', label: 'Silkscreen (pixel)', css: "'Silkscreen', monospace" },
  { id: 'pixelify', label: 'Pixelify Sans (pixel)', css: "'Pixelify Sans', sans-serif" },
  { id: 'barlow', label: 'Barlow Condensed', css: "'Barlow Condensed', sans-serif" },
  { id: 'sora', label: 'Sora', css: "'Sora', sans-serif" },
  { id: 'dela', label: 'Dela Gothic One', css: "'Dela Gothic One', sans-serif" },
  { id: 'mplus', label: 'M PLUS Rounded', css: "'M PLUS Rounded 1c', sans-serif" },
];

export function gamerFontCss(id) {
  return GAMER_FONTS.find((f) => f.id === id && f.css)?.css ?? '';
}

// Teks yang bisa diganti per bagian. def null: kata dari template (alert). URL memakai x_<id>.
export const GAMER_TEXT_FIELDS = {
  stats: [
    { id: 'title', label: 'Judul stream', max: 40, def: '', ph: 'Push rank malam ini' },
    { id: 'game', label: 'Nama game', max: 40, def: '', ph: 'Nama game yang dimainkan' },
    { id: 'live', label: 'Teks saat live', max: 12, def: 'LIVE' },
    { id: 'offline', label: 'Teks saat offline', max: 12, def: 'OFFLINE' },
    { id: 'kViewers', label: 'Label penonton', max: 14, def: 'VIEWERS' },
    { id: 'kFollows', label: 'Label follow', max: 14, def: 'FOLLOWS' },
    { id: 'kDiamonds', label: 'Label diamond', max: 14, def: 'DIAMONDS' },
  ],
  cam: [
    { id: 'name', label: 'Nama di bingkai kamera', max: 24, def: '', ph: 'Kosong: pakai username TikTok' },
  ],
  feed: [
    { id: 'tagGift', label: 'Label gift', max: 10, def: 'GIFT' },
    { id: 'tagFollow', label: 'Label follow', max: 10, def: 'FOLLOW' },
    { id: 'tagShare', label: 'Label share', max: 10, def: 'SHARE' },
    { id: 'tagChat', label: 'Label chat', max: 10, def: 'CHAT' },
    { id: 'dFollow', label: 'Teks follow', max: 30, def: 'mengikuti' },
    { id: 'dShare', label: 'Teks share', max: 30, def: 'membagikan live' },
  ],
  // Semua teks alert boleh memakai variabel seperti {user} dan {gift}, lihat GAMER_TEXT_VARS.
  alerts: [
    { id: 'tGift', label: 'Label atas gift', max: 30, def: '{tier} DROP' },
    { id: 'hGift', label: 'Judul alert gift', max: 24, def: null, word: 'gift' },
    { id: 'nGift', label: 'Nama di alert gift', max: 40, def: '{user}' },
    { id: 'sGift', label: 'Teks bawah gift', max: 50, def: '{gift} ×{count} · +{xp} XP' },
    { id: 'tFollow', label: 'Label atas follow', max: 30, def: '+1 FOLLOWER' },
    { id: 'hFollow', label: 'Judul alert follow', max: 24, def: null, word: 'follow' },
    { id: 'nFollow', label: 'Nama di alert follow', max: 40, def: '{user}' },
    { id: 'sFollow', label: 'Teks bawah follow', max: 50, def: 'mulai mengikuti' },
    { id: 'tShare', label: 'Label atas share', max: 30, def: 'LIVE SHARED' },
    { id: 'hShare', label: 'Judul alert share', max: 24, def: null, word: 'share' },
    { id: 'nShare', label: 'Nama di alert share', max: 40, def: '{user}' },
    { id: 'sShare', label: 'Teks bawah share', max: 50, def: 'membagikan live ini' },
    { id: 'tLevel', label: 'Label atas naik level', max: 30, def: 'ACHIEVEMENT UNLOCKED' },
    { id: 'hLevel', label: 'Judul naik level', max: 24, def: null, word: 'level' },
    { id: 'nLevel', label: 'Nama di alert naik level', max: 40, def: 'LEVEL {level}' },
    { id: 'sLevel', label: 'Teks bawah naik level', max: 50, def: 'Target gift tercapai' },
  ],
  xp: [
    { id: 'goalTitle', label: 'Judul bar XP', max: 30, def: 'GIFT GOAL' },
    { id: 'lvl', label: 'Awalan level', max: 8, def: 'LVL' },
  ],
  // Panel menu ala konsol: tombol yang bisa diganti namanya (kosong = tidak tampil) dan info live.
  menu: [
    { id: 'menuTitle', label: 'Judul panel', max: 20, def: 'MENU' },
    { id: 'm1', label: 'Tombol 1', max: 20, def: 'ARTWORK' },
    { id: 'm2', label: 'Tombol 2', max: 20, def: 'COMMANDS' },
    { id: 'm3', label: 'Tombol 3', max: 20, def: 'DISCORD' },
    { id: 'm4', label: 'Tombol 4', max: 20, def: '', ph: 'Kosong: tidak tampil' },
    { id: 'm5', label: 'Tombol 5', max: 20, def: '', ph: 'Kosong: tidak tampil' },
    { id: 'kLastFollow', label: 'Label follower terakhir', max: 16, def: 'LAST FOLLOW' },
    { id: 'kTopGift', label: 'Label gifter teratas', max: 16, def: 'TOP GIFT' },
  ],
};

// Arti gambar unggahan untuk setiap bagian.
export const GAMER_IMAGE_ROLES = {
  stats: 'Latar bar status',
  cam: 'Bingkai di atas kamera (pakai PNG transparan di tengah)',
  feed: 'Latar setiap baris killfeed',
  alerts: 'Gambar atau GIF di atas judul alert',
  xp: 'Ikon di kiri level',
  menu: 'Latar panel menu',
};

// Mode terpisah: ukuran bagian (tanpa jarak tepi). Link OBS = ukuran ini + GAMER_SOLO_PAD di setiap sisi,
// supaya hiasan yang keluar dari kotak (sudut kamera, bayangan, plat nama) tidak terpotong.
export const GAMER_SOLO_PAD = 40;

export function gamerPartSize(part, { format = 'landscape', camw = 480, alertImg = false } = {}) {
  const portrait = format === 'portrait';
  if (part === 'stats') return portrait ? { w: 1000, h: 128 } : { w: format === 'classic' ? 1360 : 1840, h: 68 };
  if (part === 'menu') return { w: 320, h: 340 };
  if (part === 'cam') return { w: camw, h: Math.round((camw * 9) / 16) };
  if (part === 'feed') return { w: 520, h: 400 };
  if (part === 'alerts') return { w: portrait ? 1000 : 1200, h: alertImg ? 640 : 420 };
  if (part === 'xp') return { w: portrait ? 960 : 900, h: 72 };
  return { w: 0, h: 0 };
}

export function gamerSoloCanvas(part, opts) {
  const s = gamerPartSize(part, opts);
  return { w: s.w + GAMER_SOLO_PAD * 2, h: s.h + GAMER_SOLO_PAD * 2 };
}

// ---- Teks dengan variabel ----
// Variabel yang bisa ditulis di teks alert dan teks trigger kustom. Yang tidak ada di event itu dibiarkan.
export const GAMER_TEXT_VARS = [
  { id: 'user', label: 'nama penonton' },
  { id: 'gift', label: 'nama gift' },
  { id: 'count', label: 'jumlah gift' },
  { id: 'diamonds', label: 'total diamond' },
  { id: 'xp', label: 'XP yang didapat' },
  { id: 'level', label: 'level sekarang' },
  { id: 'tier', label: 'tingkat gift (COMMON sampai LEGENDARY)' },
  { id: 'text', label: 'isi chat' },
];

export function fillGamerText(str, data) {
  return String(str ?? '').replace(/\{(\w+)\}/g, (m, k) => (data[k] === undefined || data[k] === null ? m : String(data[k])));
}

// ---- Animasi alert per event ----
export const GAMER_ALERT_KINDS = [
  { id: 'gift', label: 'Gift' },
  { id: 'follow', label: 'Follow' },
  { id: 'share', label: 'Share' },
  { id: 'level', label: 'Naik level' },
];

// '' berarti ikut gerak template.
export const GAMER_ANIM_IN = [
  { id: '', label: 'Ikut template' },
  { id: 'slam', label: 'Hantam (besar ke normal)' },
  { id: 'zoom', label: 'Zoom masuk' },
  { id: 'drop', label: 'Jatuh dari atas' },
  { id: 'rise', label: 'Naik dari bawah' },
  { id: 'left', label: 'Geser dari kiri' },
  { id: 'right', label: 'Geser dari kanan' },
  { id: 'flip', label: 'Putar balik 3D' },
  { id: 'spin', label: 'Berputar masuk' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'bounce', label: 'Memantul' },
  { id: 'fade', label: 'Muncul pelan' },
];

export const GAMER_ANIM_OUT = [
  { id: '', label: 'Ikut template' },
  { id: 'fade', label: 'Hilang pelan' },
  { id: 'zoom', label: 'Zoom keluar' },
  { id: 'up', label: 'Terbang ke atas' },
  { id: 'down', label: 'Jatuh ke bawah' },
  { id: 'left', label: 'Geser ke kiri' },
  { id: 'right', label: 'Geser ke kanan' },
  { id: 'shrink', label: 'Mengecil' },
  { id: 'spin', label: 'Berputar keluar' },
];

export const GAMER_FX = [
  { id: 'ring', label: 'Gelombang kejut' },
  { id: 'rays', label: 'Sinar berputar' },
  { id: 'glow', label: 'Cahaya di belakang' },
  { id: 'particles', label: 'Ledakan partikel' },
  { id: 'flash', label: 'Layar berkedip' },
  { id: 'shake', label: 'Layar bergetar' },
];

const animIds = (list) => new Set(list.map((a) => a.id));
const IN_IDS = animIds(GAMER_ANIM_IN);
const OUT_IDS = animIds(GAMER_ANIM_OUT);
const pick = (v, ids, def = '') => (typeof v === 'string' && ids.has(v) ? v : def);
const num = (v, min, max, def) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

// auto: efek ikut template dan tingkat gift (sinar, flash, dan getar hanya untuk gift besar dan naik level).
// dur 0: lama tampil ikut pengaturan umum.
export function normalizeAlertFx(saved) {
  const out = {};
  for (const kind of GAMER_ALERT_KINDS) {
    const f = saved && typeof saved === 'object' ? saved[kind.id] || {} : {};
    const fx = {};
    for (const e of GAMER_FX) fx[e.id] = f.fx?.[e.id] !== false;
    out[kind.id] = {
      in: pick(f.in, IN_IDS),
      out: pick(f.out, OUT_IDS),
      auto: f.auto !== false,
      fx,
      emoji: str(f.emoji, 24).trim(),
      dur: num(f.dur, 0, 15, 0),
      off: Boolean(f.off),
    };
  }
  return out;
}

// ---- Trigger kustom: animasi sendiri saat sesuatu terjadi di live ----
export const GAMER_TRIGGER_WHEN = [
  { id: 'gift', label: 'Gift apa saja' },
  { id: 'giftname', label: 'Gift tertentu', value: 'text', ph: 'Nama gift, misalnya Rose' },
  { id: 'diamonds', label: 'Gift senilai minimal', value: 'number', ph: 'Jumlah diamond, misalnya 100' },
  { id: 'follow', label: 'Follow' },
  { id: 'share', label: 'Share' },
  { id: 'level', label: 'Naik level (bar XP penuh)' },
  { id: 'chat', label: 'Chat berisi kata', value: 'text', ph: 'Kata, misalnya !hype' },
];

export const GAMER_TRIGGER_POSITIONS = [
  { id: 'center', label: 'Tengah' },
  { id: 'top', label: 'Atas' },
  { id: 'bottom', label: 'Bawah' },
  { id: 'left', label: 'Kiri' },
  { id: 'right', label: 'Kanan' },
  { id: 'full', label: 'Layar penuh' },
];

export const GAMER_TRIGGER_MAX = 12;
// Nama file unggahan yang disimpan server: 24 huruf hex dan jenis filenya.
export const GAMER_MEDIA_RE = /^[0-9a-f]{24}\.(png|jpg|webp|gif|webm|mp4|mp3|wav|ogg)$/;
const WHEN_IDS = new Set(GAMER_TRIGGER_WHEN.map((w) => w.id));
const POS_IDS = new Set(GAMER_TRIGGER_POSITIONS.map((p) => p.id));

export function mediaType(file) {
  const ext = String(file).split('.').pop();
  if (['webm', 'mp4'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'ogg'].includes(ext)) return 'audio';
  return 'image';
}

export function normalizeTriggers(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const t of list.slice(0, GAMER_TRIGGER_MAX)) {
    if (!t || typeof t !== 'object') continue;
    const media = typeof t.media === 'string' && GAMER_MEDIA_RE.test(t.media) && mediaType(t.media) !== 'audio' ? t.media : '';
    const sound = typeof t.sound === 'string' && GAMER_MEDIA_RE.test(t.sound) && mediaType(t.sound) === 'audio' ? t.sound : '';
    out.push({
      id: typeof t.id === 'string' && /^[a-z0-9]{4,16}$/.test(t.id) ? t.id : Math.random().toString(36).slice(2, 10),
      name: str(t.name, 30),
      on: t.on !== false,
      when: pick(t.when, WHEN_IDS, 'gift'),
      value: str(String(t.value ?? ''), 40).trim(),
      media,
      sound,
      text: str(t.text, 80),
      anim: pick(t.anim, IN_IDS, 'zoom') || 'zoom',
      pos: pick(t.pos, POS_IDS, 'center'),
      size: num(t.size, 10, 100, 40),
      dur: num(t.dur, 1, 30, 5),
      volume: num(t.volume, 0, 100, 100),
      keepAlert: t.keepAlert !== false,
    });
  }
  return out;
}

// Apakah satu trigger cocok dengan event dari live. ev: { type, giftName, diamonds, text }.
export function triggerMatches(t, ev) {
  if (!t.on) return false;
  const v = t.value.toLowerCase();
  if (t.when === 'gift') return ev.type === 'gift';
  if (t.when === 'giftname') return ev.type === 'gift' && Boolean(v) && String(ev.giftName || '').toLowerCase() === v;
  if (t.when === 'diamonds') return ev.type === 'gift' && Number(ev.diamonds) >= (Number(t.value) || 0);
  if (t.when === 'chat') return ev.type === 'chat' && Boolean(v) && String(ev.text || '').toLowerCase().includes(v);
  return ev.type === t.when;
}
