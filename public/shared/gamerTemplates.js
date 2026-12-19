// Gamer Studio: satu overlay lengkap untuk streaming game (bar status, bingkai kamera, killfeed, alert besar, dan bar XP).
// Dipakai panel dan overlay gamer.html, jadi id dan warnanya sama di keduanya.
// Kata-kata alert per template ditulis dengan istilah gaming yang umum dipakai streamer.
export const GAMER_TEMPLATES = [
  {
    id: 'neon',
    label: 'Neon Arena',
    hint: 'Garis neon berputar, teks glitch, dan scanline',
    colors: ['#00f0ff', '#ff2bd6', '#08061a'],
    words: { gift: 'POWER UP', follow: 'NEW CHALLENGER', share: 'SIGNAL BOOST', level: 'LEVEL UP' },
  },
  {
    id: 'tactical',
    label: 'Tactical Ops',
    hint: 'HUD militer, braket sudut, dan garis peringatan',
    colors: ['#9dff3a', '#ffb000', '#0c0e0c'],
    words: { gift: 'AIRDROP INBOUND', follow: 'NEW RECRUIT', share: 'INTEL SHARED', level: 'RANK UP' },
  },
  {
    id: 'arcade',
    label: 'Retro Arcade',
    hint: 'Kotak piksel, huruf 8-bit, dan animasi patah-patah',
    colors: ['#ffd400', '#ff3b3b', '#000000'],
    words: { gift: 'BONUS!', follow: '1UP!', share: 'CO-OP JOIN', level: 'STAGE CLEAR' },
  },
  {
    id: 'royale',
    label: 'Battle Royale',
    hint: 'Panel miring, oranye tegas, dan kilau menyapu',
    colors: ['#ff8a00', '#ffd23f', '#101826'],
    words: { gift: 'LEGENDARY LOOT', follow: 'SQUAD UP', share: 'REINFORCEMENT', level: 'VICTORY' },
  },
  {
    id: 'rpg',
    label: 'Fantasy RPG',
    hint: 'Bingkai emas berukir, gulungan, dan percikan sihir',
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
