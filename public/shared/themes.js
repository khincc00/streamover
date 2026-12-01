// Tema global: 11 tema yang sama dipakai di chat, alert, musik (Spotify dan YT Music), running teks, dan papan skor.
// Id-nya sama di semua overlay, jadi satu pilihan di panel menyamakan semuanya. Pengaturan custom di tiap overlay tetap bisa dipakai.
const TEMPLATE_THEMES = [
  { id: 'apple', label: 'Liquid Glass', hint: 'Kaca cair dengan blur tebal' },
  { id: 'cyberpunk', label: 'Cyberpunk', hint: 'Sudut tajam, neon, dan garis pemindai' },
  { id: 'y2k', label: 'Y2K', hint: 'Gelembung krom dengan warna pastel' },
  { id: 'kawaii', label: 'Kawaii', hint: 'Sudut membulat dengan telinga kucing' },
  { id: 'minimalis', label: 'Minimalis Putih', hint: 'Putih polos dengan garis tipis' },
  { id: 'vaporwave', label: 'Vaporwave', hint: 'Latar ungu dengan bingkai gradien' },
  { id: 'grunge', label: 'Grunge', hint: 'Kertas sobek dengan selotip kuning' },
  { id: 'esports', label: 'Esports', hint: 'HUD taktis dengan garis hijau' },
  { id: 'pixel', label: 'Pixel 8-bit', hint: 'Kotak tegas dengan bayangan piksel' },
  { id: 'cottage', label: 'Cottagecore', hint: 'Kertas krem dengan nuansa botani' },
  { id: 'comic', label: 'Komik', hint: 'Balon komik dengan titik halftone' },
];

export const GLOBAL_THEMES = TEMPLATE_THEMES.map((theme) => ({
  ...theme,
  chat: theme.id,
  music: theme.id,
  running: theme.id,
  board: theme.id,
}));

export function isGlobalTheme(id) {
  return GLOBAL_THEMES.some((t) => t.id === id);
}
