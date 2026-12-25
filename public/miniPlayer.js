// Mini player di jendela sendiri yang selalu di atas aplikasi lain, juga saat browser diminimize.
// Memakai Document Picture-in-Picture (Chrome dan Edge di komputer). Suara tetap keluar dari player YouTube di
// panel, karena memindahkan player itu akan memuat ulang lagunya. Jendela ini menampilkan dan mengendalikannya.

export const miniPlayerSupported = 'documentPictureInPicture' in window;

const svg = (body) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
const ICON = {
  prev: svg('<path d="M6 5h2.4v14H6zM19 5v14L9 12z"/>'),
  next: svg('<path d="M15.6 5H18v14h-2.4zM5 5l10 7-10 7z"/>'),
  play: svg('<path d="M7 4.5v15l12.5-7.5z"/>'),
  pause: svg('<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>'),
};

const CSS = `
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body { display: flex; flex-direction: column; overflow: hidden; background: #111114; color: #f5f5f7; font: 13px/1.35 system-ui, sans-serif; }
  .art { flex: 1; min-height: 0; background: #1c1c20 center / cover no-repeat; }
  .body { display: grid; gap: 10px; padding: 14px; min-width: 0; }
  .title, .artist { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .title { font-size: 15px; font-weight: 700; }
  .artist { opacity: .65; }
  .seek { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; font-size: 11px; font-variant-numeric: tabular-nums; }
  input { width: 100%; height: 4px; margin: 0; accent-color: #fff; cursor: pointer; }
  .controls { display: flex; justify-content: center; align-items: center; gap: 14px; }
  button { display: grid; place-items: center; width: 38px; height: 38px; padding: 0; border: 0; border-radius: 50%; background: rgba(255,255,255,.1); color: inherit; cursor: pointer; }
  button:hover { background: rgba(255,255,255,.2); }
  button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  button svg { width: 18px; height: 18px; }
  #toggle { width: 46px; height: 46px; background: #fff; color: #111114; }
  @media (max-height: 230px) {
    body { flex-direction: row; align-items: center; }
    .art { flex: 0 0 34%; align-self: stretch; }
    .body { flex: 1; gap: 8px; padding: 10px 12px; }
  }
  @media (max-height: 130px) { .seek { display: none; } }
`;

// getProgress(): { current, duration } dalam detik. onControl('prev'|'toggle'|'next'), onSeek(0 sampai 1).
// onChange(open) dipanggil saat jendela dibuka atau ditutup.
export function createMiniPlayer({ getProgress, clock, onControl, onSeek, onChange }) {
  let win = null;
  let track = { title: '', artist: '', image: '', playing: false, note: '' };

  function render() {
    if (!win) return;
    const $ = (id) => win.document.getElementById(id);
    $('title').textContent = track.title || 'Belum ada lagu';
    $('artist').textContent = track.note || track.artist || '';
    $('art').style.backgroundImage = track.image ? `url("${track.image}")` : '';
    const label = track.playing ? 'Jeda' : 'Putar';
    if ($('toggle').getAttribute('aria-label') !== label) {
      $('toggle').innerHTML = track.playing ? ICON.pause : ICON.play;
      $('toggle').setAttribute('aria-label', label);
    }
    win.document.title = track.title || 'Streamover';
  }

  async function toggle() {
    if (win) {
      win.close();
      return;
    }
    const opened = await window.documentPictureInPicture.requestWindow({ width: 340, height: 360 });
    win = opened;
    const doc = opened.document;
    doc.documentElement.lang = 'id';
    const style = doc.createElement('style');
    style.textContent = CSS;
    doc.head.append(style);
    doc.body.innerHTML = `
      <div id="art" class="art"></div>
      <div class="body">
        <div><div id="title" class="title"></div><div id="artist" class="artist"></div></div>
        <div class="seek"><span id="now">0:00</span><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Posisi lagu"><span id="total">0:00</span></div>
        <div class="controls">
          <button id="prev" type="button" aria-label="Sebelumnya">${ICON.prev}</button>
          <button id="toggle" type="button"></button>
          <button id="next" type="button" aria-label="Berikutnya">${ICON.next}</button>
        </div>
      </div>`;
    for (const action of ['prev', 'toggle', 'next']) doc.getElementById(action).addEventListener('click', () => onControl(action));

    const seek = doc.getElementById('seek');
    let seeking = false;
    seek.addEventListener('input', () => { seeking = true; });
    seek.addEventListener('change', () => {
      onSeek(Number(seek.value) / 1000);
      seeking = false;
    });
    // Timer milik jendela ini: timer panel diperlambat browser saat panel diminimize.
    const tick = () => {
      const { current, duration } = getProgress();
      doc.getElementById('now').textContent = clock(current);
      doc.getElementById('total').textContent = clock(duration);
      if (!seeking) seek.value = String(duration ? Math.round((current / duration) * 1000) : 0);
    };
    opened.setInterval(tick, 500);
    opened.addEventListener('pagehide', () => {
      win = null;
      onChange(false);
    }, { once: true });
    tick();
    render();
    onChange(true);
  }

  return {
    toggle,
    update(next) {
      track = next;
      render();
    },
  };
}
