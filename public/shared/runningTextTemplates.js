// Template running text. Dipakai overlay (lewat kelas rt-*) dan kartu pilihan di panel.
export const RUNNING_TEXT_TEMPLATES = [
  { id: 'script', label: 'Script tangan', desc: 'Tulisan tangan, seperti sampel video' },
  { id: 'classic', label: 'Classic bold', desc: 'Huruf tebal kapital, bayangan tegas' },
  { id: 'neon', label: 'Neon glow', desc: 'Teks bercahaya dengan glow' },
  { id: 'outline', label: 'Outline', desc: 'Hanya garis tepi, isi transparan' },
  { id: 'pill', label: 'Pill', desc: 'Teks di dalam kapsul gelap' },
  { id: 'cinematic', label: 'Sinematik', desc: 'Bilah hitam, huruf kapital berjarak seperti kredit film' },
  { id: 'apple', label: 'Liquid Glass', desc: 'Kaca cair dengan blur tebal' },
  { id: 'cyberpunk', label: 'Cyberpunk', desc: 'Huruf neon dengan bayangan cyan dan pink' },
  { id: 'y2k', label: 'Y2K', desc: 'Kapsul krom ungu dan pink' },
  { id: 'kawaii', label: 'Kawaii', desc: 'Kotak merah muda membulat' },
  { id: 'minimalis', label: 'Minimalis Putih', desc: 'Kotak hitam polos dengan garis bawah tipis' },
  { id: 'vaporwave', label: 'Vaporwave', desc: 'Latar ungu dengan bingkai gradien' },
  { id: 'grunge', label: 'Grunge', desc: 'Pita hitam dengan garis kuning, sedikit miring' },
  { id: 'esports', label: 'Esports', desc: 'Bilah gelap dengan garis hijau' },
  { id: 'pixel', label: 'Pixel 8-bit', desc: 'Kotak tegas dengan bayangan piksel' },
  { id: 'cottage', label: 'Cottagecore', desc: 'Kotak cokelat krem dengan huruf serif' },
  { id: 'comic', label: 'Komik', desc: 'Kotak hitam dengan garis kuning tebal' },
  { id: 'kaca', label: 'Kaca', desc: 'Kaca buram dengan garis tipis, seperti chat Kaca' },
  { id: 'ticker', label: 'Berjalan', desc: 'Tulisan terus bergeser ke samping, tanpa berkedip' },
  { id: 'tick-sinematik', label: 'Berjalan Sinematik', desc: 'Bilah hitam dengan garis tipis, huruf kredit film yang berjalan' },
  { id: 'tick-premium', label: 'Berjalan Premium', desc: 'Bilah gelap dengan garis emas dan huruf berwarna emas' },
  { id: 'tick-neon', label: 'Berjalan Neon', desc: 'Huruf neon yang berjalan dengan cahaya terang' },
  { id: 'tick-kaca', label: 'Berjalan Kaca', desc: 'Bilah kaca buram yang berjalan dengan garis tipis' },
];

export const DEFAULT_RUNNING_TEXT_TEMPLATE = 'script';

export function isRunningTextTemplate(id) {
  return RUNNING_TEXT_TEMPLATES.some((t) => t.id === id);
}

// Animasi masuk dan keluar tiap kata (hanya untuk template selain 'ticker'). Frame-nya ada di overlay/running-text.html.
// 'gulir' adalah animasi bawaan yang sudah dipakai sejak awal.
export const RUNNING_ANIMATIONS = [
  { id: 'gulir', label: 'Gulir' },
  { id: 'geser', label: 'Geser' },
];

export const DEFAULT_RUNNING_ANIMATION = 'gulir';

export function isRunningAnimation(id) {
  return RUNNING_ANIMATIONS.some((a) => a.id === id);
}

// Template Berjalan: tulisannya terus bergeser (bukan kata satu per satu). Semuanya memakai arah dan kecepatan.
export const RUNNING_TICKERS = ['ticker', 'tick-sinematik', 'tick-premium', 'tick-neon', 'tick-kaca'];

export function isRunningTicker(id) {
  return RUNNING_TICKERS.includes(id);
}

// Arah tulisan yang berjalan terus (template Berjalan).
export const RUNNING_DIRECTIONS = [
  { id: 'left', label: 'Kiri' },
  { id: 'right', label: 'Kanan' },
];

export const DEFAULT_RUNNING_DIRECTION = 'left';

export function isRunningDirection(id) {
  return RUNNING_DIRECTIONS.some((d) => d.id === id);
}

// Orientasi running text. Vertikal menyusun huruf tegak dari atas ke bawah (S, T, R, E, A, M).
// Untuk template Berjalan, arah Kiri jadi ke atas dan Kanan jadi ke bawah.
export const RUNNING_ORIENTATIONS = [
  { id: 'h', label: 'Horizontal' },
  { id: 'v', label: 'Vertikal' },
];

export const DEFAULT_RUNNING_ORIENTATION = 'h';

export function isRunningOrientation(id) {
  return RUNNING_ORIENTATIONS.some((o) => o.id === id);
}

// Label arah saat orientasi vertikal. Nilai yang disimpan tetap 'left' dan 'right'.
export const RUNNING_DIRECTION_LABELS_V = { left: 'Ke atas', right: 'Ke bawah' };

// Kecepatan tulisan berjalan, dalam piksel per detik.
export const RUNNING_SPEED = { min: 20, max: 800, step: 10, default: 120 };

// Pilihan jenis huruf. 'default' memakai huruf bawaan template. Font lain dimuat dari Google Fonts.
// RUNNING_TEXT_FONTS_URL harus sama dengan link di index.html dan overlay/running-text.html.
export const RUNNING_TEXT_FONTS = [
  { id: 'default', label: 'Sesuai template' },
  { id: 'dafoe', label: 'Mr Dafoe', family: 'Mr Dafoe', weight: 400, fallback: 'cursive' },
  { id: 'pacifico', label: 'Pacifico', family: 'Pacifico', weight: 400, fallback: 'cursive' },
  { id: 'lobster', label: 'Lobster', family: 'Lobster', weight: 400, fallback: 'cursive' },
  { id: 'dancing', label: 'Dancing Script', family: 'Dancing Script', weight: 700, fallback: 'cursive' },
  { id: 'bebas', label: 'Bebas Neue', family: 'Bebas Neue', weight: 400, fallback: 'sans-serif' },
  { id: 'anton', label: 'Anton', family: 'Anton', weight: 400, fallback: 'sans-serif' },
  { id: 'bangers', label: 'Bangers', family: 'Bangers', weight: 400, fallback: 'cursive' },
  { id: 'righteous', label: 'Righteous', family: 'Righteous', weight: 400, fallback: 'sans-serif' },
  { id: 'playfair', label: 'Playfair Display', family: 'Playfair Display', weight: 800, fallback: 'serif' },
  { id: 'montserrat', label: 'Montserrat', family: 'Montserrat', weight: 800, fallback: 'sans-serif' },
];

export const RUNNING_TEXT_FONTS_URL = 'https://fonts.googleapis.com/css2?family=Mr+Dafoe:wght@400&family=Pacifico:wght@400&family=Lobster:wght@400&family=Dancing+Script:wght@700&family=Bebas+Neue:wght@400&family=Anton:wght@400&family=Bangers:wght@400&family=Righteous:wght@400&family=Playfair+Display:wght@800&family=Montserrat:wght@800&display=swap';

export const DEFAULT_RUNNING_TEXT_FONT = 'default';

export function isRunningTextFont(id) {
  return RUNNING_TEXT_FONTS.some((f) => f.id === id);
}

// Gaya huruf untuk font pilihan. Null berarti pakai huruf bawaan template.
export function runningTextFontStyle(id) {
  const font = RUNNING_TEXT_FONTS.find((f) => f.id === id && f.family);
  if (!font) return null;
  return { fontFamily: `"${font.family}", ${font.fallback}`, fontWeight: String(font.weight) };
}
