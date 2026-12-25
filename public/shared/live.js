// Link OBS yang tetap: ?live=<id>&key=... tidak memuat pengaturan apa pun.
// Pengaturannya diambil dari server sebelum overlay jalan, lalu ditaruh di alamat halaman ini, jadi overlay
// membacanya dari location.search seperti biasa. Link lama yang memuat pengaturan sendiri tidak tersentuh.
const own = new URLSearchParams(location.search);
const id = own.get('live');
const key = own.get('key') || '';
const CARRY_KEY = `streamover.carry.${id}`;
const CARRY_MAX_MS = 30000;

let version = null;
let reloadTimer = null;
let saver = null;
let carried = null;

if (id) {
  carried = takeCarried();
  const link = await load();
  version = link.v;
  const params = new URLSearchParams(link.query);
  params.set('live', id);
  if (key) params.set('key', key);
  history.replaceState(null, '', `${location.pathname}?${params}`);
  // Overlay yang sudah dihapus di panel tidak menampilkan apa-apa, bukan isi bawaan.
  if (!link.v) document.documentElement.style.visibility = 'hidden';
}

async function load() {
  for (;;) {
    try {
      const query = new URLSearchParams({ id, key });
      const res = await fetch(`/api/overlay-link?${query}`, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch { /* server belum bisa dihubungi: dicoba lagi */ }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

function takeCarried() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CARRY_KEY) || 'null');
    sessionStorage.removeItem(CARRY_KEY);
    return saved && Date.now() - saved.at < CARRY_MAX_MS ? saved.data : null;
  } catch {
    return null;
  }
}

// Server mengirim versi semua overlay saat tersambung dan setiap ada perubahan.
// Halaman ini hanya dimuat ulang kalau versi overlay ini sendiri yang berubah.
export function onLinkVersions(versions) {
  if (!id) return;
  clearTimeout(reloadTimer);
  if ((versions?.[id] || '') === version) return;
  reloadTimer = setTimeout(() => {
    try {
      if (saver) sessionStorage.setItem(CARRY_KEY, JSON.stringify({ at: Date.now(), data: saver() }));
    } catch { /* storage diblokir: overlay mulai kosong */ }
    location.reload();
  }, 150);
}

// Isi yang harus bertahan saat pengaturan berubah, misalnya chat yang sedang tampil.
// `save` dipanggil tepat sebelum dimuat ulang. Hasilnya isi dari sebelum dimuat ulang, atau null.
export function carry(save) {
  saver = save;
  return carried;
}
