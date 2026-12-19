// Template overlay lirik. Dipakai overlay/lyrics.html (kelas tpl-*) dan kartu pilihan di panel.
// lines: jumlah baris yang tampil sekaligus. anchor: posisi di layar, 'center' atau 'bottom'.
// align 'end' meletakkan baris aktif di bawah (seperti chat), selain itu di tengah.
export const LYRICS_TEMPLATES = [
  { id: 'subtitle', label: 'Subtitle', desc: 'Teks rapi di bawah layar seperti subtitle film, berganti baris demi baris', lines: 1, anchor: 'bottom' },
  { id: 'kinetic', label: 'Kinetic', desc: 'Kata bersusun dengan ukuran dan kemiringan berbeda, masuk satu per satu lalu berdenyut', lines: 1, anchor: 'center' },
  { id: 'kode', label: 'Kode', desc: 'Jendela editor kode: nomor baris, baris lewat jadi komentar, baris aktif diketik', lines: 7, anchor: 'center' },
  { id: 'kodek', label: 'Kode Kinetik', desc: 'Lirik diketik sebagai kode, kamera menempel ke kursor dengan zoom dan kemiringan berganti. Latar editor bisa dimatikan', lines: 1, anchor: 'center' },
  { id: '3d', label: '3D', desc: 'Huruf bervolume, baris aktif maju ke depan. Kemiringan diatur di Perspektif lirik', lines: 5, anchor: 'center' },
  { id: 'zine', label: 'Zine', desc: 'Potongan huruf majalah dengan kertas, selotip, dan getaran stop-motion', lines: 1, anchor: 'center' },
  { id: 'chat', label: 'Chat', desc: 'Lirik jadi gelembung pesan bergantian kiri dan kanan', lines: 5, anchor: 'center', align: 'end' },
  { id: 'tulisan', label: 'Tulisan tangan', desc: 'Huruf tulisan tangan yang digores bingkai demi bingkai dengan getaran halus', lines: 1, anchor: 'center' },
  { id: 'glitch', label: 'Glitch', desc: 'Huruf meleleh masuk, memanjang mengikuti ketukan, dan pecah seperti sinyal rusak', lines: 1, anchor: 'center' },
  { id: 'kaligram', label: 'Kaligram', desc: 'Sembilan baris lirik disusun membentuk hati, baris aktif menyala', lines: 9, anchor: 'center' },
];

export const DEFAULT_LYRICS_TEMPLATE = 'subtitle';

export function isLyricsTemplate(id) {
  return LYRICS_TEMPLATES.some((t) => t.id === id);
}

export function lyricsTemplate(id) {
  return LYRICS_TEMPLATES.find((t) => t.id === id) ?? LYRICS_TEMPLATES[0];
}
