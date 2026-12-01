// Gambar latar untuk chat, alert, dan running text. Dipakai overlay OBS dan pratinjau di panel.
// Gambarnya disimpan per akun di server. Kunci overlay ikut di URL supaya OBS bisa memuat gambar tanpa login,
// dan versi (bgv) berubah setiap upload supaya gambar baru langsung tampil.
// Overlay memakai slot 'chat' (chat dan alert) atau 'running' (running text).
export function applyOverlayBg(element, params, slot) {
  if (params.get('bgimg') !== '1') return;
  const query = new URLSearchParams();
  if (params.get('key')) query.set('key', params.get('key'));
  query.set('v', params.get('bgv') || '0');
  element.classList.add('has-bg');
  // Lapisan gelap di atas gambar supaya teks tetap terbaca.
  element.style.setProperty('--ov-bg-image', `linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)), url("/api/overlay-bg/${slot}?${query}")`);
}
