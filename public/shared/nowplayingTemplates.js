import { NP_STYLE_TEMPLATES } from './npStyles.js';

// Daftar template overlay Spotify (lagu yang sedang diputar). Dipakai overlay OBS dan panel kontrol.
// Sepuluh template gaya lirik (npStyles.js) ditaruh sebelum Custom.
export const NOWPLAYING_TEMPLATES = [
  { id: 'classic', label: 'Klasik', hint: 'Kartu gelap dengan sampul kotak' },
  { id: 'retro', label: 'Retro', hint: 'Kaset krem dengan bayangan tegas' },
  { id: 'modern', label: 'Modern', hint: 'Kaca terang gaya Apple Music' },
  { id: 'neon', label: 'Neon', hint: 'Cahaya neon di latar gelap' },
  { id: 'vinyl', label: 'Vinyl', hint: 'Sampul bulat yang berputar' },
  { id: 'apple', label: 'Liquid Glass', hint: 'Kaca cair dengan blur tebal' },
  { id: 'cinematic', label: 'Sinematik', hint: 'Bilah hitam dengan huruf kredit film' },
  { id: 'minimal', label: 'Minimal', hint: 'Kartu putih polos dengan garis tipis' },
  { id: 'lyrics', label: 'Lirik', hint: 'Teks besar gaya karaoke tanpa kotak' },
  { id: 'cyberpunk', label: 'Cyberpunk', hint: 'Sudut tajam, neon, dan garis pemindai' },
  { id: 'y2k', label: 'Y2K', hint: 'Gelembung krom dengan warna pastel' },
  { id: 'kawaii', label: 'Kawaii', hint: 'Sudut membulat dengan garis merah muda' },
  { id: 'minimalis', label: 'Minimalis Putih', hint: 'Putih polos dengan garis tipis' },
  { id: 'vaporwave', label: 'Vaporwave', hint: 'Latar ungu dengan bingkai gradien' },
  { id: 'grunge', label: 'Grunge', hint: 'Kertas sobek dengan selotip kuning' },
  { id: 'esports', label: 'Esports', hint: 'HUD taktis dengan garis hijau' },
  { id: 'pixel', label: 'Pixel 8-bit', hint: 'Kotak tegas dengan bayangan piksel' },
  { id: 'cottage', label: 'Cottagecore', hint: 'Kertas krem dengan nuansa botani' },
  { id: 'comic', label: 'Komik', hint: 'Balon komik dengan titik halftone' },
  ...NP_STYLE_TEMPLATES,
  { id: 'custom', label: 'Custom', hint: 'Background, warna, dan font sendiri' },
];

export const DEFAULT_NOWPLAYING_TEMPLATE = 'apple';

export function isNowPlayingTemplate(id) {
  return NOWPLAYING_TEMPLATES.some((template) => template.id === id);
}
