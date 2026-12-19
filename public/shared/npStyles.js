// Template judul lagu yang mengikuti 10 gaya lirik (lihat shared/lyricsTemplates.js).
// Dipakai overlay/nowplaying.html (tampil di OBS, dengan animasi) dan kartu contoh di panel (diam).
// Gayanya ada di overlay/nowplaying-templates.css dengan kelas np-<id> dan npx.

export const NP_STYLE_TEMPLATES = [
  { id: 'subtitle', label: 'Subtitle', hint: 'Judul dan artis dalam kotak gelap seperti subtitle film' },
  { id: 'kinetic', label: 'Kinetic', hint: 'Kata judul bertumpuk dengan ukuran berbeda, masuk satu per satu' },
  { id: 'kode', label: 'Kode', hint: 'Jendela editor, judul diketik sebagai play("...")' },
  { id: '3d', label: '3D', hint: 'Huruf bervolume. Kemiringan diatur di Perspektif' },
  { id: 'zine', label: 'Zine', hint: 'Potongan huruf majalah dengan selotip, bergetar stop-motion' },
  { id: 'chat', label: 'Chat', hint: 'Judul dan artis jadi gelembung pesan' },
  { id: 'tulisan', label: 'Tulisan tangan', hint: 'Judul ditulis tangan dengan getaran halus' },
  { id: 'glitch', label: 'Glitch', hint: 'Huruf meleleh masuk dan pecah seperti sinyal rusak' },
  { id: 'kaligram', label: 'Kaligram', hint: 'Judul dan artis disusun membentuk hati' },
  { id: 'kodek', label: 'Kode Kinetik', hint: 'Judul diketik sebagai kode, kamera mengikuti kursor' },
];

const IDS = new Set(NP_STYLE_TEMPLATES.map((t) => t.id));

export function isNpStyle(id) {
  return IDS.has(id);
}

// ---- Pembuat elemen kecil. Semua teks lewat textContent supaya judul lagu tidak bisa menyisipkan markup. ----
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function words(text, cls = 'w') {
  return text.split(/\s+/).filter(Boolean).map((word, i) => {
    const w = el('span', cls, word);
    w.style.setProperty('--i', i);
    return w;
  });
}

// Satu baris kode dari potongan [kelas, teks]. Teks disimpan per huruf supaya bisa diketik.
function codeLine(className, parts) {
  const line = el('div', className);
  const tokens = parts.map(([cls, text]) => {
    const span = el('span', cls, text);
    line.append(span);
    return { span, cls, chars: [...text] };
  });
  return { line, tokens, total: tokens.reduce((n, t) => n + t.chars.length, 0) };
}

// Isi kotak sesuai gaya. state: teks kecil "Sedang diputar" atau "Dijeda".
export function renderNpStyle(box, track, id) {
  const title = track.title || '';
  const artist = track.artist || '';
  const state = track.playing === false ? 'Dijeda' : 'Sedang diputar';
  box.replaceChildren();
  box.classList.add('npx');
  box._np = {};

  switch (id) {
    case 'kinetic':
    case 'zine': {
      const t = el('div', 'x-title');
      t.append(...words(title));
      box.append(t, el('div', 'x-artist', artist));
      break;
    }
    case 'kode': {
      const win = el('div', 'k-win');
      const bar = el('div', 'k-bar', 'now_playing.js');
      const body = el('div', 'k-body');
      const lines = [
        codeLine('k-line', [['t-cmt', `// ${state.toLowerCase()}`]]),
        codeLine('k-line', [['t-fn', 'play'], ['t-punc', '("'], ['t-str', title], ['t-punc', '");']]),
        codeLine('k-line', [['t-kw', 'let '], ['t-var', 'artist'], ['t-punc', ' = "'], ['t-str', artist], ['t-punc', '";']]),
      ];
      body.append(...lines.map((l) => l.line));
      win.append(bar, body);
      box.append(win);
      box._np = { lines, caret: el('span', 'k-caret') };
      lines[2].line.append(box._np.caret);
      break;
    }
    case 'chat': {
      const head = el('div', 'c-head', state);
      box.append(head, el('div', 'c-msg out', title), el('div', 'c-msg in', artist));
      break;
    }
    case 'kaligram': {
      const heart = el('div', 'h-heart');
      // Baris hati bergantian judul dan artis. Baris teratas dibagi dua untuk dua lengkung.
      HEART.forEach((share, r) => {
        const row = el('div', 'h-row');
        row.classList.toggle('alt', r % 2 === 1);
        const text = r % 2 === 0 ? title : artist;
        const parts = share === null ? splitHalf(text) : [text];
        for (const part of parts) row.append(el('span', '', part));
        heart.append(row);
      });
      box.append(heart);
      break;
    }
    case 'kodek': {
      const win = el('div', 'kk-win');
      const sheet = el('div', 'kk-sheet');
      const tab = el('div', 'kk-tab', 'now_playing.rs');
      const lines = [
        codeLine('kk-l band-1', [['t-fn', 'now_playing'], ['t-punc', '("'], ['t-str', title], ['t-punc', '")']]),
        codeLine('kk-l band-2', [['t-punc', '    .'], ['t-fn', 'by'], ['t-punc', '("'], ['t-str', artist], ['t-punc', '");']]),
        codeLine('kk-l band-0', [['t-cmt', `// ♪ ${state.toLowerCase()}`]]),
      ];
      sheet.append(tab, ...lines.map((l) => l.line));
      win.append(sheet);
      box.append(win);
      box._np = { lines, sheet, win, caret: el('span', 'kk-caret'), ghost: el('span', 'kk-ghost', '"') };
      break;
    }
    default: {
      // subtitle, 3d, tulisan, glitch: judul dan artis saja. Glitch memakai salinan teks di ::before dan ::after.
      const t = el('div', 'x-title');
      const span = el('span', '', title);
      span.dataset.text = title;
      t.append(span);
      const a = el('div', 'x-artist');
      a.append(el('span', '', artist));
      box.append(t, a);
    }
  }
}

// ---- Kaligram: lebar tiap baris mengikuti bentuk hati (dalam em). null = dua lengkung atas. ----
const HEART = [null, 0.9, 1, 0.97, 0.86, 0.7, 0.52, 0.34, 0.16];
const HEART_WIDTH = 22; // em
const HEART_ROW = 2.1; // em

function splitHalf(text) {
  const list = text.split(/\s+/).filter(Boolean);
  if (list.length > 1) {
    const half = Math.ceil(list.length / 2);
    return [list.slice(0, half).join(' '), list.slice(half).join(' ')];
  }
  const chars = [...text];
  const half = Math.ceil(chars.length / 2);
  return [chars.slice(0, half).join('') || '♥', chars.slice(half).join('') || '♥'];
}

// Ukuran huruf tiap baris dihitung dalam em dari lebar teks, jadi hasilnya sama di OBS dan di kartu kecil panel.
function fitHeart(box) {
  const rows = box.querySelectorAll('.h-row');
  rows.forEach((row, r) => {
    const share = HEART[r];
    const spans = [...row.children];
    const em = parseFloat(getComputedStyle(row).fontSize) || 16;
    const target = (share === null ? HEART_WIDTH * 0.44 : HEART_WIDTH * share) * em;
    const cap = HEART_ROW * 0.9;
    for (const span of spans) {
      span.style.fontSize = '10em';
      span.style.letterSpacing = '0px';
      const width = span.getBoundingClientRect().width || 1;
      const size = Math.min(cap, (10 * target) / width);
      span.style.fontSize = `${size}em`;
      if (size >= cap - 0.01) {
        const gaps = Math.max(1, [...span.textContent].length - 1);
        const extra = (target - span.getBoundingClientRect().width) / gaps;
        span.style.letterSpacing = `${Math.max(0, Math.min(size * em * 0.5, extra))}px`;
      }
    }
  });
}

// ---- Mengetik kode: n huruf pertama sebuah baris, dengan kursor di ujungnya. ----
function reveal(line, n, caret, ghost) {
  let left = n;
  let after = null;
  let inString = false;
  for (const token of line.tokens) {
    const shown = Math.max(0, Math.min(token.chars.length, left));
    token.span.textContent = token.chars.slice(0, shown).join('');
    if (left > 0) {
      after = token.span;
      inString = token.cls === 't-str' && shown < token.chars.length;
    }
    left -= token.chars.length;
  }
  if (!caret) return;
  if (after) after.after(caret);
  else line.tokens[0].span.before(caret);
  if (ghost) {
    if (inString) caret.after(ghost);
    else ghost.remove();
  }
}

// Kode Kinetik: kamera memindahkan titik kursor ke 58% lebar dan 50% tinggi jendela, lalu memperbesar dan memiringkan.
const KK_CAMERA = [[1.45, -3, 6, -8], [1.9, 2, -4, 6], [1.25, -1.5, 8, -4]];

// zoomOverride dipakai kartu contoh di panel supaya judul dan artis sama-sama terlihat.
function aim(box, index, zoomOverride) {
  const { lines, sheet, win, caret } = box._np;
  const line = lines[index];
  const target = caret.isConnected && line.line.contains(caret) ? caret : line.tokens.at(-1).span;
  const cx = line.line.offsetLeft + target.offsetLeft + target.offsetWidth;
  const cy = line.line.offsetTop + line.line.offsetHeight / 2;
  const [cameraZoom, roll, tiltX, tiltY] = KK_CAMERA[index % KK_CAMERA.length];
  const zoom = zoomOverride ?? cameraZoom;
  sheet.style.transform = `translate(${win.clientWidth * 0.58}px, ${win.clientHeight * 0.5}px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotate(${roll}deg) scale(${zoom}) translate(${-cx}px, ${-cy}px)`;
  // Baris sebelum yang aktif blur dan redup, seperti fokus kamera.
  lines.forEach((l, i) => {
    const d = index - i;
    l.line.style.filter = d > 0 ? `blur(${Math.min(4, d * 1.4)}px)` : '';
    l.line.style.opacity = d > 0 ? String(Math.max(0.2, 1 - d * 0.3)) : '';
    l.line.style.visibility = i > index ? 'hidden' : '';
  });
}

// Tata letak yang perlu ukuran (hati, kamera). Dipanggil setelah kotak ada di halaman.
export function layoutNpStyle(box, id) {
  if (!box.isConnected) return;
  if (id === 'kaligram') fitHeart(box);
  if (id === 'kodek') {
    box._np.sheet.classList.add('jump');
    box._np.lines.forEach((l) => reveal(l, l.total));
    box._np.lines[1].line.append(box._np.caret);
    aim(box, 1, 0.85);
    void box._np.sheet.offsetHeight;
    box._np.sheet.classList.remove('jump');
  }
}

// Animasi di OBS: Kode dan Kode Kinetik mengetik judul dan artis huruf demi huruf. Gaya lain memakai animasi CSS.
// Mengembalikan fungsi untuk menghentikan animasi saat lagu berganti.
export function startNpStyle(box, id) {
  if (id !== 'kode' && id !== 'kodek') return () => {};
  const { lines, caret, ghost } = box._np;
  // Kode: baris komentar sudah ada, judul dan artis diketik. Kode Kinetik: judul, artis, lalu komentar.
  const order = id === 'kode' ? [1, 2] : [0, 1, 2];
  if (id === 'kode') {
    reveal(lines[1], 0);
    reveal(lines[2], 0);
  } else {
    lines.forEach((l) => reveal(l, 0));
    box._np.sheet.classList.add('jump');
    aim(box, 0);
    void box._np.sheet.offsetHeight;
    box._np.sheet.classList.remove('jump');
  }
  const STEP = 55; // ms per huruf
  const PAUSE = 350; // jeda antarbaris
  const START = 300;
  // Jadwal tiap baris dihitung dari waktu, bukan dari jumlah timer yang sudah jalan. Kalau browser atau OBS
  // memperlambat timer (misalnya tab di belakang), ketikan melompat ke posisi yang benar, bukan merayap.
  const plan = [];
  let at = START;
  for (const index of order) {
    plan.push({ index, start: at });
    at += lines[index].total * STEP + PAUSE;
  }
  const begin = performance.now();
  let shown = { line: -1, n: -1 };
  let stopped = false;
  let frame = null;
  caret.classList.remove('idle');
  const tick = () => {
    if (stopped) return;
    const elapsed = performance.now() - begin;
    // Baris yang sedang diketik: yang terakhir sudah dimulai.
    let current = 0;
    while (current + 1 < plan.length && elapsed >= plan[current + 1].start) current += 1;
    const step = plan[current];
    // Panjang baris dibaca setiap kali, karena teks status bisa berubah (Dijeda / Sedang diputar) saat sedang diketik.
    const total = lines[step.index].total;
    const n = Math.max(0, Math.min(total, Math.floor((elapsed - step.start) / STEP) + 1));
    if (current !== shown.line || n !== shown.n) {
      // Baris sebelumnya ditulis penuh, sekalipun ada huruf yang terlewat karena timer lambat.
      for (let k = 0; k < current; k += 1) reveal(lines[plan[k].index], lines[plan[k].index].total);
      reveal(lines[step.index], elapsed < step.start ? 0 : n, caret, id === 'kodek' ? ghost : null);
      if (id === 'kodek') aim(box, step.index);
      shown = { line: current, n };
    }
    const done = current === plan.length - 1 && n >= total;
    if (done) {
      caret.classList.add('idle');
      if (ghost) ghost.remove();
      return;
    }
    frame = setTimeout(tick, STEP / 2);
  };
  frame = setTimeout(tick, START);
  return () => {
    stopped = true;
    clearTimeout(frame);
  };
}

// Teks kecil status (Sedang diputar / Dijeda) diperbarui tanpa membangun ulang dan tanpa mengulang animasi.
export function updateNpState(box, id, playing) {
  const state = playing === false ? 'dijeda' : 'sedang diputar';
  if (id === 'chat') {
    const head = box.querySelector('.c-head');
    if (head) head.textContent = playing === false ? 'Dijeda' : 'Sedang diputar';
  }
  if (id === 'kode' && box._np.lines) box._np.lines[0].tokens[0].span.textContent = `// ${state}`;
  if (id === 'kodek' && box._np.lines) {
    const comment = box._np.lines[2].tokens[0];
    comment.chars = [...`// ♪ ${state}`];
    box._np.lines[2].total = comment.chars.length;
    if (comment.span.textContent) comment.span.textContent = comment.chars.join('');
  }
}
