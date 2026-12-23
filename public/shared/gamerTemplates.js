// Gamer Studio: satu overlay lengkap untuk streaming game (bar status, bingkai kamera, killfeed, alert besar, dan bar XP).
// Dipakai panel dan overlay gamer.html, jadi id dan warnanya sama di keduanya.
// Kata-kata alert per template ditulis dengan istilah gaming yang umum dipakai streamer.
export const GAMER_TEMPLATES = [
  {
    id: 'neon',
    label: 'Neon Arena',
    hint: 'Kaca neon, garis berlari, glitch RGB, dan scanline kamera',
    colors: ['#00f0ff', '#ff2bd6', '#08061a'],
    words: { gift: 'POWER UP', follow: 'NEW CHALLENGER', share: 'SIGNAL BOOST', level: 'LEVEL UP' },
  },
  {
    id: 'tactical',
    label: 'Tactical Ops',
    hint: 'HUD militer, kunci target, radar, dan peluru pelacak',
    colors: ['#9dff3a', '#ffb000', '#0c0e0c'],
    words: { gift: 'AIRDROP INBOUND', follow: 'NEW RECRUIT', share: 'INTEL SHARED', level: 'RANK UP' },
  },
  {
    id: 'arcade',
    label: 'Retro Arcade',
    hint: 'Piksel CRT, warna berganti, garis semut, dan INSERT COIN',
    colors: ['#ffd400', '#ff3b3b', '#000000'],
    words: { gift: 'BONUS!', follow: '1UP!', share: 'CO-OP JOIN', level: 'STAGE CLEAR' },
  },
  {
    id: 'royale',
    label: 'Battle Royale',
    hint: 'Panel miring, tiang cahaya loot, dan kilau menyapu',
    colors: ['#ff8a00', '#ffd23f', '#101826'],
    words: { gift: 'LEGENDARY LOOT', follow: 'SQUAD UP', share: 'REINFORCEMENT', level: 'VICTORY' },
  },
  {
    id: 'rpg',
    label: 'Fantasy RPG',
    hint: 'Bingkai emas, lingkaran sihir, gulungan, dan bar mana',
    colors: ['#e8b54a', '#8b5cf6', '#1a0f07'],
    words: { gift: 'TREASURE FOUND', follow: 'NEW ALLY', share: 'QUEST SHARED', level: 'LEVEL UP' },
  },
];

export const DEFAULT_GAMER_TEMPLATE = 'neon';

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
  alerts: [
    { id: 'hGift', label: 'Judul alert gift', max: 24, def: null, word: 'gift' },
    { id: 'hFollow', label: 'Judul alert follow', max: 24, def: null, word: 'follow' },
    { id: 'hShare', label: 'Judul alert share', max: 24, def: null, word: 'share' },
    { id: 'hLevel', label: 'Judul naik level', max: 24, def: null, word: 'level' },
    { id: 'sFollow', label: 'Teks bawah follow', max: 40, def: 'mulai mengikuti' },
    { id: 'sShare', label: 'Teks bawah share', max: 40, def: 'membagikan live ini' },
    { id: 'sLevel', label: 'Teks bawah naik level', max: 40, def: 'Target gift tercapai' },
  ],
  xp: [
    { id: 'goalTitle', label: 'Judul bar XP', max: 30, def: 'GIFT GOAL' },
    { id: 'lvl', label: 'Awalan level', max: 8, def: 'LVL' },
  ],
};

// Arti gambar unggahan untuk setiap bagian.
export const GAMER_IMAGE_ROLES = {
  stats: 'Latar bar status',
  cam: 'Bingkai di atas kamera (pakai PNG transparan di tengah)',
  feed: 'Latar setiap baris killfeed',
  alerts: 'Gambar atau GIF di atas judul alert',
  xp: 'Ikon di kiri level',
};

// Mode terpisah: ukuran bagian (tanpa jarak tepi). Link OBS = ukuran ini + GAMER_SOLO_PAD di setiap sisi,
// supaya hiasan yang keluar dari kotak (sudut kamera, bayangan, plat nama) tidak terpotong.
export const GAMER_SOLO_PAD = 40;

export function gamerPartSize(part, { format = 'landscape', camw = 480, alertImg = false } = {}) {
  const portrait = format === 'portrait';
  if (part === 'stats') return portrait ? { w: 1000, h: 128 } : { w: 1840, h: 68 };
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
