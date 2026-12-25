import { connectHub } from '/shared/ws.js';
import { createMiniPlayer, miniPlayerSupported } from '/miniPlayer.js';
import { startYouTubePlayer } from '/shared/ytPlayer.js';
import { chatRow } from '/shared/chatRow.js';
import { CHAT_TEMPLATES, DEFAULT_CHAT_TEMPLATE, isChatTemplate } from '/shared/chatTemplates.js';
import { CHAT_ALIGNS, CHAT_ANIMATIONS, CHAT_GRADIENTS, DEFAULT_CHAT_STYLE, applyStyle, normalizeStyle } from '/shared/chatStyle.js';
import { NOWPLAYING_TEMPLATES, DEFAULT_NOWPLAYING_TEMPLATE, isNowPlayingTemplate } from '/shared/nowplayingTemplates.js';
import { DEFAULT_PERSPECTIVE, PERSPECTIVE_LIMITS } from '/shared/perspective.js';
import { applyOverlayBg } from '/shared/overlayBg.js';
import { GLOBAL_THEMES } from '/shared/themes.js';
import {
  GAMER_TEMPLATES, DEFAULT_GAMER_TEMPLATE, isGamerTemplate, GAMER_CAM_POSITIONS, isGamerCamPosition,
  GAMER_FORMATS, gamerFormat, GAMER_FONTS, GAMER_TEXT_FIELDS, GAMER_IMAGE_ROLES, gamerSoloCanvas,
  GAMER_TEXT_VARS, GAMER_ALERT_KINDS, GAMER_ANIM_IN, GAMER_ANIM_OUT, GAMER_FX, normalizeAlertFx,
  GAMER_TRIGGER_WHEN, GAMER_TRIGGER_POSITIONS, GAMER_TRIGGER_MAX, normalizeTriggers, mediaType,
} from '/shared/gamerTemplates.js';
import { NOTIFY_SOUNDS, NOTIFY_VOLUME, isNotifySound, playNotify } from '/shared/notifySound.js';
import { RUNNING_ANIMATIONS, DEFAULT_RUNNING_ANIMATION, isRunningAnimation, RUNNING_DIRECTIONS, DEFAULT_RUNNING_DIRECTION, isRunningDirection, RUNNING_SPEED, isRunningTicker, RUNNING_ORIENTATIONS, DEFAULT_RUNNING_ORIENTATION, isRunningOrientation, RUNNING_DIRECTION_LABELS_V } from '/shared/runningTextTemplates.js';
import { isNpStyle, renderNpStyle, layoutNpStyle } from '/shared/npStyles.js';
import { LYRICS_TEMPLATES, DEFAULT_LYRICS_TEMPLATE, isLyricsTemplate } from '/shared/lyricsTemplates.js';
import { RUNNING_TEXT_TEMPLATES, DEFAULT_RUNNING_TEXT_TEMPLATE, isRunningTextTemplate, RUNNING_TEXT_FONTS, DEFAULT_RUNNING_TEXT_FONT, isRunningTextFont, runningTextFontStyle } from '/shared/runningTextTemplates.js';

const $ = (id) => document.getElementById(id);

const PREVIEW_WIDTH = 1920;
const FEED_MAX = 60;
const SETTINGS_KEY = 'streamover.settings';
// Warna bawaan template custom, dipakai kalau nilai yang tersimpan tidak valid.
const DEFAULT_SETTINGS_COLORS = { npBgColor: '#121212', npTextColor: '#ffffff', npAccentColor: '#1ed760' };

// Spotify dan YT Music punya overlay sendiri. Keduanya memakai nowplaying.html, dan ?source= memilih sumbernya.
const OVERLAYS = {
  chat: { label: 'Chat', file: 'chat.html' },
  alerts: { label: 'Alert', file: 'alerts.html' },
  nowplaying: { label: 'Spotify', file: 'nowplaying.html', source: 'spotify' },
  youtube: { label: 'YT Music', file: 'nowplaying.html', source: 'youtube' },
  lyrics: { label: 'Lirik Spotify', file: 'lyrics.html', source: 'spotify' },
  lyricsyt: { label: 'Lirik YT Music', file: 'lyrics.html', source: 'youtube' },
  tts: { label: 'Pembaca komentar', file: 'tts.html' },
  soundboard: { label: 'Soundboard', file: 'soundboard.html' },
  gifters: { label: 'Top gifter', file: 'leaderboard.html', board: 'gifters' },
  tappers: { label: 'Top tap', file: 'leaderboard.html', board: 'tappers' },
  runningtext: { label: 'Running text', file: 'running-text.html' },
  gamer: { label: 'Overlay gamer', file: 'gamer.html' },
};

// Halaman sesuai menu sidebar: Dashboard, Template Studio, Spotify Studio, YT Music Studio, Alert, Running text, Soundboard, Papan Skor, Gamer Studio, Streamer, Settings.
const VIEW_NAMES = ['home', 'musik', 'ytmusic', 'running', 'soundboard', 'board', 'gamer', 'streamers', 'settings'];
// Template chat dan alert ada di satu halaman dengan tab. Link lama #/lab (Overlay Lab, sudah dihapus) membuka tab chat.
const STUDIO_TABS = { studio: 'chat', chat: 'chat', alert: 'alert', lab: 'chat' };

// Batas overlay running text. Tiap overlay punya link OBS sendiri.
const RUNNING_MAX = 6;
// Kunci running text versi lama (satu overlay). Dipindahkan ke runningTexts lalu dihapus.
const LEGACY_RUNNING_KEYS = ['runningWords', 'runningHold', 'runningSize', 'runningColor', 'runningTemplate'];

const STATE_LABEL = {
  idle: 'Belum terhubung',
  connecting: 'Menghubungkan…',
  connected: 'Terhubung ke live',
  disconnected: 'Live terputus',
  ended: 'Live sudah berakhir',
  error: 'Gagal terhubung',
};

const FEED_TEXT = {
  chat: (msg) => msg.text,
  gift: (msg) => `mengirim ${msg.gift.name} x${msg.gift.count}`,
  follow: () => 'mulai mengikuti',
  share: () => 'membagikan live ini',
};

const settings = {
  size: 22,
  max: 15,
  chatMode: 'history', // 'history': daftar chat, 'latest': satu pesan terbaru saja
  chatHold: 6, // detik pesan terbaru tampil di mode 'latest'
  chatNames: 'side', // posisi nama penonton: 'side' di samping komentar, 'top' di atas komentar
  chatAlign: 'left', // perataan chat: 'left', 'center', 'right', atau 'justify' (rata kiri-kanan)
  alertAlign: 'center', // perataan alert: sama seperti chat
  duration: 4,
  template: DEFAULT_CHAT_TEMPLATE,
  spotifyTemplate: DEFAULT_NOWPLAYING_TEMPLATE,
  youtubeTemplate: DEFAULT_NOWPLAYING_TEMPLATE,
  npFit: 'content', // overlay lagu: 'content' (sesuai lagu) or 'fixed' (ukuran tetap)
  npAlign: 'left', // 'left', 'center', or 'right'
  npWidth: 560, // width in px for fixed size
  lyricsTemplate: DEFAULT_LYRICS_TEMPLATE, // template lirik: id dari LYRICS_TEMPLATES
  lyricsCodeBg: true, // Kode Kinetik: latar jendela editor
  lyricsFont: 'default', // jenis huruf lirik: id dari RUNNING_TEXT_FONTS, 'default' memakai huruf sistem
  lyricsColor: '#ffffff', // warna teks lirik
  lyricsShadow: true, // bayangan teks lirik (bawaan aktif)
  lyricsStroke: false, // garis tepi teks lirik
  lyricsStrokeColor: '#000000', // warna garis tepi
  lyricsGlow: false, // cahaya (glow) di sekitar teks, dengan warna teks
  npBgColor: '#121212', // template custom: warna background
  npTextColor: '#ffffff', // template custom: warna teks
  npAccentColor: '#1ed760', // template custom: warna status (Sedang diputar / Dijeda)
  npFont: 'default', // template custom: jenis huruf, id dari RUNNING_TEXT_FONTS
  npBgVer: 0, // template custom: versi background, berubah setiap upload agar overlay memuat ulang
  chatSnd: 'off', // suara notifikasi chat: off, ding, pop, chime, atau custom (suara sendiri)
  chatSndVol: 70, // volume suara chat, 0 sampai 100
  chatSndVer: 0, // versi suara sendiri untuk chat, berubah setiap upload
  alertSnd: 'ding', // suara notifikasi alert, sama seperti chat
  alertSndVol: 70,
  alertSndVer: 0,
  chatBg: false, // gambar latar di chat dan alert aktif
  chatBgVer: 0, // versi gambar latar chat dan alert, berubah setiap upload
  runBgVer: 0, // versi gambar latar running text, dipakai semua overlay running text yang memilihnya
  ttsChat: false, // baca komentar chat
  ttsAlert: false, // baca alert gift, follow, dan share
  ttsJoin: false, // baca penonton yang bergabung ke live
  ttsPrefix: false, // kalau aktif, hanya komentar yang diawali !tts yang dibaca
  ttsRate: 1, // kecepatan bicara, 0.5 sampai 2
  ttsVoice: '', // nama suara. Kosong berarti otomatis, suara bahasa Indonesia kalau ada
  username: '',
  ...DEFAULT_CHAT_STYLE,
  ...readJson(SETTINGS_KEY),
};

// Perspektif per overlay. Saved values are clamped so a bad saved value can't break the overlay.
// Running text punya perspektif sendiri di tiap overlay, jadi tidak ada di sini.
// Top gifter dan top tap memakai satu perspektif bersama, 'boards'.
const PERSP_KEYS = ['chat', 'alerts', 'nowplaying', 'youtube', 'lyrics', 'boards'];
const PERSP_TARGETS = [...PERSP_KEYS, 'runningtext'];

// Makes sure every setting has a valid value, whether it came from this browser or the server.
const CHAT_MODES = [
  { id: 'history', label: 'Riwayat chat' },
  { id: 'latest', label: '1 pesan terbaru' },
];

// Papan skor (top gifter dan top tap): tampilan yang sama untuk keduanya, dan judul masing-masing.
const BOARD_THEMES = [
  { id: 'glass', label: 'Kaca' },
  { id: 'neon', label: 'Neon' },
  { id: 'gold', label: 'Emas' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'cinematic', label: 'Sinematik' },
  { id: 'classic', label: 'Klasik' },
  { id: 'apple', label: 'Liquid Glass' },
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'y2k', label: 'Y2K' },
  { id: 'kawaii', label: 'Kawaii' },
  { id: 'minimalis', label: 'Minimalis Putih' },
  { id: 'vaporwave', label: 'Vaporwave' },
  { id: 'grunge', label: 'Grunge' },
  { id: 'esports', label: 'Esports' },
  { id: 'pixel', label: 'Pixel 8-bit' },
  { id: 'cottage', label: 'Cottagecore' },
  { id: 'comic', label: 'Komik' },
  { id: 'custom', label: 'Kustom' },
];
const BOARD_POSITIONS = [
  { id: 'tl', label: 'Kiri atas' },
  { id: 'tr', label: 'Kanan atas' },
  { id: 'bl', label: 'Kiri bawah' },
  { id: 'br', label: 'Kanan bawah' },
];
// titleColor '' means the theme chooses the title colour. Fonts are ids from RUNNING_TEXT_FONTS.
const BOARD_DEFAULTS = { theme: 'glass', pos: 'tl', n: 5, size: 30, color: '#ffffff', accent: '#6ee7ff', bg: '#000000', bga: 60, font: 'default', titleFont: 'default', titleColor: '', titleGift: '', titleTap: '' };

function normalizeBoard(saved = {}) {
  const b = { ...BOARD_DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
  return {
    theme: BOARD_THEMES.some((t) => t.id === b.theme) ? b.theme : BOARD_DEFAULTS.theme,
    pos: BOARD_POSITIONS.some((p) => p.id === b.pos) ? b.pos : BOARD_DEFAULTS.pos,
    n: clampTo(Math.round(Number(b.n)) || 5, { min: 1, max: 10 }),
    size: clampTo(Math.round(Number(b.size)) || 30, { min: 12, max: 80 }),
    color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : BOARD_DEFAULTS.color,
    accent: /^#[0-9a-f]{6}$/i.test(b.accent) ? b.accent : BOARD_DEFAULTS.accent,
    bg: /^#[0-9a-f]{6}$/i.test(b.bg) ? b.bg : BOARD_DEFAULTS.bg,
    bga: clampTo(Number.isFinite(Number(b.bga)) ? Math.round(Number(b.bga)) : 60, { min: 0, max: 100 }),
    font: isRunningTextFont(b.font) ? b.font : BOARD_DEFAULTS.font,
    titleFont: isRunningTextFont(b.titleFont) ? b.titleFont : BOARD_DEFAULTS.titleFont,
    titleColor: /^#[0-9a-f]{6}$/i.test(b.titleColor) ? b.titleColor : '',
    titleGift: typeof b.titleGift === 'string' ? b.titleGift.slice(0, 40) : '',
    titleTap: typeof b.titleTap === 'string' ? b.titleTap.slice(0, 40) : '',
  };
}

// Gamer Studio: satu overlay lengkap untuk streaming game. Bagian-bagiannya bisa dinyalakan atau dimatikan.
// accent '' berarti warna dari template.
const GAMER_PARTS = [
  { id: 'stats', label: 'Bar status atas' },
  { id: 'cam', label: 'Bingkai kamera' },
  { id: 'feed', label: 'Killfeed' },
  { id: 'alerts', label: 'Alert besar' },
  { id: 'xp', label: 'Bar XP (target gift)' },
  { id: 'menu', label: 'Panel menu & info' },
];
// mode 'single': satu link berisi semua bagian. 'split': satu link per bagian, ditambahkan satu per satu.
const GAMER_MODES = [
  { id: 'single', label: 'Satu overlay' },
  { id: 'split', label: 'Terpisah per bagian' },
];
const GAMER_DEFAULTS = {
  mode: 'single', format: 'landscape', pos: { landscape: {}, portrait: {} },
  tpl: DEFAULT_GAMER_TEMPLATE, cam: 'bl', camw: 480, goal: 1000,
  duration: 5, feedChat: false, accent: '', parts: { stats: true, cam: true, feed: true, alerts: true, xp: true },
  texts: {}, style: {}, fx: {}, triggers: [], hide: [],
};
// Gaya kustom satu bagian. '' berarti ikut template. img: versi gambar unggahan (0 = tanpa gambar).
const GAMER_STYLE_DEFAULTS = { acc: '', acc2: '', text: '', bg: '', bga: 80, font: '', plain: false, img: 0 };
const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v);

const GAMER_TEXT_IDS = new Set(Object.values(GAMER_TEXT_FIELDS).flat().map((f) => f.id));

// Ukuran bagian hasil tarik pegangan di pratinjau: 0.4 sampai 2.5, per 0.01. 1 berarti ukuran asli.
function gamerScale(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(2.5, Math.max(0.4, Math.round(n * 100) / 100));
}

function normalizeGamer(saved = {}) {
  const g = { ...GAMER_DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const parts = {};
  for (const part of GAMER_PARTS) parts[part.id] = g.parts?.[part.id] !== false;
  const format = gamerFormat(g.format).id;
  // Posisi hasil drag di pratinjau, terpisah untuk setiap format: { landscape: { feed: { x, y } }, portrait: {} }.
  // Bagian tanpa posisi memakai tata letak template. Data lama ({ feed: { x, y } }) dianggap landscape.
  const oldFlat = g.pos && !g.pos.landscape && !g.pos.portrait;
  const pos = {};
  for (const f of GAMER_FORMATS) {
    pos[f.id] = {};
    const src = oldFlat ? (f.id === 'landscape' ? g.pos : {}) : g.pos?.[f.id];
    for (const part of GAMER_PARTS) {
      const p = src?.[part.id];
      if (p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
        pos[f.id][part.id] = { x: clampTo(Math.round(Number(p.x)), { min: 0, max: f.w }), y: clampTo(Math.round(Number(p.y)), { min: 0, max: f.h }) };
        const scale = gamerScale(p.s);
        if (scale !== 1) pos[f.id][part.id].s = scale;
      }
    }
  }
  // Teks kustom. Pengaturan lama menyimpan title, game, name, dan goalTitle langsung di g.
  const texts = {};
  for (const fields of Object.values(GAMER_TEXT_FIELDS)) {
    for (const f of fields) {
      const v = text(g.texts?.[f.id] ?? g[f.id], f.max).trim();
      if (v) texts[f.id] = v;
    }
  }
  const style = {};
  for (const part of GAMER_PARTS) {
    const st = { ...GAMER_STYLE_DEFAULTS, ...(g.style?.[part.id] || {}) };
    style[part.id] = {
      acc: isHex(st.acc) ? st.acc : '',
      acc2: isHex(st.acc2) ? st.acc2 : '',
      text: isHex(st.text) ? st.text : '',
      bg: isHex(st.bg) ? st.bg : '',
      bga: clampTo(Math.round(Number(st.bga)), { min: 0, max: 100 }) || 0,
      font: GAMER_FONTS.some((f) => f.id === st.font) ? st.font : '',
      plain: Boolean(st.plain),
      img: Number(st.img) > 0 ? Number(st.img) : 0,
    };
  }
  return {
    mode: GAMER_MODES.some((m) => m.id === g.mode) ? g.mode : 'single',
    format,
    pos,
    texts,
    style,
    tpl: isGamerTemplate(g.tpl) ? g.tpl : GAMER_DEFAULTS.tpl,
    cam: isGamerCamPosition(g.cam) ? g.cam : GAMER_DEFAULTS.cam,
    camw: clampTo(Math.round(Number(g.camw)) || 480, { min: 280, max: 800 }),
    goal: clampTo(Math.round(Number(g.goal)) || 1000, { min: 10, max: 100000 }),
    duration: clampTo(Math.round(Number(g.duration)) || 5, { min: 2, max: 15 }),
    feedChat: Boolean(g.feedChat),
    accent: /^#[0-9a-f]{6}$/i.test(g.accent) ? g.accent : '',
    parts,
    fx: normalizeAlertFx(g.fx),
    hide: Array.isArray(g.hide) ? g.hide.filter((id) => GAMER_TEXT_IDS.has(id)) : [],
    triggers: normalizeTriggers(g.triggers),
  };
}

function sanitizeSettings() {
  settings.board = normalizeBoard(settings.board);
  settings.gamer = normalizeGamer(settings.gamer);
  if (!isChatTemplate(settings.template)) settings.template = DEFAULT_CHAT_TEMPLATE;
  if (!isNowPlayingTemplate(settings.spotifyTemplate)) settings.spotifyTemplate = DEFAULT_NOWPLAYING_TEMPLATE;
  if (!isNowPlayingTemplate(settings.youtubeTemplate)) settings.youtubeTemplate = DEFAULT_NOWPLAYING_TEMPLATE;
  if (!['content', 'fixed'].includes(settings.npFit)) settings.npFit = 'content';
  if (!['left', 'center', 'right'].includes(settings.npAlign)) settings.npAlign = 'left';
  if (!isLyricsTemplate(settings.lyricsTemplate)) settings.lyricsTemplate = DEFAULT_LYRICS_TEMPLATE;
  settings.lyricsCodeBg = settings.lyricsCodeBg !== false;
  if (!isRunningTextFont(settings.lyricsFont)) settings.lyricsFont = 'default';
  for (const key of ['npBgColor', 'npTextColor', 'npAccentColor']) {
    if (!/^#[0-9a-f]{6}$/i.test(settings[key])) settings[key] = DEFAULT_SETTINGS_COLORS[key];
  }
  if (!isRunningTextFont(settings.npFont)) settings.npFont = 'default';
  settings.npBgVer = Number(settings.npBgVer) || 0;
  settings.chatBg = Boolean(settings.chatBg);
  settings.chatBgVer = Number(settings.chatBgVer) || 0;
  settings.runBgVer = Number(settings.runBgVer) || 0;
  if (!isNotifySound(settings.chatSnd)) settings.chatSnd = 'off';
  if (!isNotifySound(settings.alertSnd)) settings.alertSnd = 'ding';
  settings.chatSndVol = clampTo(Number(settings.chatSndVol) || 0, { min: NOTIFY_VOLUME.min, max: NOTIFY_VOLUME.max });
  settings.alertSndVol = clampTo(Number(settings.alertSndVol) || 0, { min: NOTIFY_VOLUME.min, max: NOTIFY_VOLUME.max });
  settings.chatSndVer = Number(settings.chatSndVer) || 0;
  settings.alertSndVer = Number(settings.alertSndVer) || 0;
  if (!/^#[0-9a-f]{6}$/i.test(settings.lyricsColor)) settings.lyricsColor = '#ffffff';
  // Jumlah baris sekarang ditentukan template, jadi pengaturan lama ini dibuang.
  delete settings.lyricsLines;
  settings.lyricsShadow = settings.lyricsShadow !== false;
  settings.lyricsStroke = Boolean(settings.lyricsStroke);
  settings.lyricsGlow = Boolean(settings.lyricsGlow);
  if (!/^#[0-9a-f]{6}$/i.test(settings.lyricsStrokeColor)) settings.lyricsStrokeColor = '#000000';
  settings.ttsChat = Boolean(settings.ttsChat);
  settings.ttsAlert = Boolean(settings.ttsAlert);
  settings.ttsJoin = Boolean(settings.ttsJoin);
  settings.ttsPrefix = Boolean(settings.ttsPrefix);
  settings.ttsRate = clampTo(Number(settings.ttsRate) || 1, { min: 0.5, max: 2 });
  settings.ttsVoice = typeof settings.ttsVoice === 'string' ? settings.ttsVoice.slice(0, 100) : '';
  settings.npWidth = clampTo(Number(settings.npWidth) || 560, { min: 300, max: 1000 });
  if (!CHAT_MODES.some((m) => m.id === settings.chatMode)) settings.chatMode = 'history';
  settings.chatHold = clampTo(Number(settings.chatHold) || 6, { min: 2, max: 120 });
  if (!['side', 'top'].includes(settings.chatNames)) settings.chatNames = 'side';
  if (!CHAT_ALIGNS.some((a) => a.id === settings.chatAlign)) settings.chatAlign = 'left';
  if (!CHAT_ALIGNS.some((a) => a.id === settings.alertAlign)) settings.alertAlign = 'center';
  sanitizeRunningTexts();
  Object.assign(settings, normalizeStyle(settings));
  settings.persp = normalizePersp(settings.persp);
}
sanitizeSettings();

// Setiap overlay running text: nama, template, font, kata, lama, ukuran, warna, dan perspektif.
function newRunningText(name) {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name,
    template: DEFAULT_RUNNING_TEXT_TEMPLATE,
    font: DEFAULT_RUNNING_TEXT_FONT,
    words: 'Photography,Videography,Streaming,Tutorial',
    hold: 1.4, // detik tiap kata tampil
    size: 96,
    color: '#ffffff',
    anim: DEFAULT_RUNNING_ANIMATION, // animasi tiap kata: gulir atau geser (template Berjalan tidak memakai ini)
    dir: DEFAULT_RUNNING_DIRECTION, // arah tulisan berjalan: left atau right
    speed: RUNNING_SPEED.default, // kecepatan tulisan berjalan, px per detik
    orient: DEFAULT_RUNNING_ORIENTATION, // orientasi: h (horizontal) atau v (vertikal)
    bg: false, // pakai gambar latar running text (gambarnya satu untuk semua overlay running text)
    persp: { ...DEFAULT_PERSPECTIVE },
  };
}

// Memastikan daftar overlay ada dan valid. Versi lama hanya punya satu running text di kunci terpisah,
// jadi itu dipindah menjadi overlay pertama.
function sanitizeRunningTexts() {
  if (!Array.isArray(settings.runningTexts) || !settings.runningTexts.length) {
    const first = newRunningText('Running text 1');
    const legacy = {
      words: settings.runningWords,
      template: settings.runningTemplate,
      hold: settings.runningHold,
      size: settings.runningSize,
      color: settings.runningColor,
      persp: settings.persp?.runningtext,
    };
    for (const [key, value] of Object.entries(legacy)) {
      if (value !== undefined) first[key] = value;
    }
    settings.runningTexts = [first];
  }
  for (const key of LEGACY_RUNNING_KEYS) delete settings[key];
  settings.runningTexts = settings.runningTexts.slice(0, RUNNING_MAX).map(cleanRunningText);
  if (!settings.runningTexts.some((t) => t.id === settings.runningSelected)) {
    settings.runningSelected = settings.runningTexts[0].id;
  }
}

function cleanRunningText(item, index) {
  const id = typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : newRunningText('').id;
  return {
    id,
    name: String(item.name ?? '').slice(0, 30) || `Running text ${index + 1}`,
    template: isRunningTextTemplate(item.template) ? item.template : DEFAULT_RUNNING_TEXT_TEMPLATE,
    font: isRunningTextFont(item.font) ? item.font : DEFAULT_RUNNING_TEXT_FONT,
    words: String(item.words ?? '').slice(0, 400),
    hold: clampTo(Number(item.hold) || 1.4, { min: 0.5, max: 10 }),
    size: clampTo(Number(item.size) || 96, { min: 16, max: 300 }),
    color: /^#[0-9a-f]{6}$/i.test(item.color) ? item.color : '#ffffff',
    anim: isRunningAnimation(item.anim) ? item.anim : DEFAULT_RUNNING_ANIMATION,
    dir: isRunningDirection(item.dir) ? item.dir : DEFAULT_RUNNING_DIRECTION,
    speed: clampTo(Number(item.speed) || RUNNING_SPEED.default, { min: RUNNING_SPEED.min, max: RUNNING_SPEED.max }),
    orient: isRunningOrientation(item.orient) ? item.orient : DEFAULT_RUNNING_ORIENTATION,
    bg: Boolean(item.bg),
    persp: normalizeAxes(item.persp),
  };
}

function selectedRunningText() {
  return settings.runningTexts.find((t) => t.id === settings.runningSelected) ?? settings.runningTexts[0];
}

// Perspektif untuk satu overlay. Running text mengambil dari overlay yang sedang dipilih.
function perspOf(key) {
  return key === 'runningtext' ? selectedRunningText().persp : settings.persp[key];
}

// The chat's style. Its alignment is chatAlign; the alert overlay has its own alertAlign.
function chatStyle() {
  return normalizeStyle({ ...settings, align: settings.chatAlign });
}

const SAMPLE_CHAT = [
  { nickname: 'rina.live', text: 'halo semua!' },
  { nickname: 'budi_kopi', text: 'keren banget kontennya' },
  { nickname: 'sari88', text: 'siap ikut giveaway nanti' },
];

let skipWelcome = false; // Set when the user picks "Lewati, coba tanpa live".
let dashboardShown = false;
let previousState = 'idle';
let previewTimer = null;
let spotifyStatus = null;
let youtubeStatus = null;
let dockPlayer = null; // the YT Music player in the bottom dock
let ytMode = 'player'; // 'player' (YouTube player in the dock) or 'extension' (YT Music tab)
let playOrder = 'playlist'; // 'playlist' (in order) or 'shuffle'
const counts = { chat: 0, gift: 0, follow: 0, share: 0 };

// localStorage is only used for per-browser conveniences, so every access is guarded.
function readLocal(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}
function readJson(key) {
  try {
    return JSON.parse(readLocal(key)) || {};
  } catch {
    return {};
  }
}
function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the panel still works without it.
  }
}

// Settings are kept in this browser for instant reloads and on the server, which is the copy
// that survives a cleared or different browser. Saves are batched so a slider drag sends one request.
let saveTimer = null;
function saveSettings() {
  writeLocal(SETTINGS_KEY, JSON.stringify(settings));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => pushSettings(false), 300);
  // Every change may move the overlays into or out of a global theme, so the status is updated here too.
  renderGlobalTheme();
}

// keepalive lets the request finish even while the page is closing.
async function pushSettings(keepalive) {
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...settings, overlayLinks: overlayLinks() }),
      keepalive,
    });
    // A 404 here means the running server is older than this panel and needs a restart.
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch {
    if (!keepalive) toast('Pengaturan belum tersimpan di server');
  }
}

// A change made just before closing the tab is still sent.
window.addEventListener('pagehide', () => {
  if (saveTimer) pushSettings(true);
});

// Tanpa salinan dari server, pengaturan browser ini tidak boleh langsung dikirim ke overlay di OBS.
let settingsLoaded = false;
async function loadSettings() {
  try {
    const saved = await api('/api/settings');
    settingsLoaded = true;
    if (Object.keys(saved).length) {
      // Daftar default dari startup tidak boleh menutupi running text versi lama di server.
      if (!Array.isArray(saved.runningTexts)) delete settings.runningTexts;
      Object.assign(settings, saved);
      sanitizeSettings();
    } else {
      // First run with the server copy: send this browser's settings up.
      saveSettings();
    }
  } catch {
    // The server can't be reached, so this browser's copy stays in use.
  }
}

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 1600);
}

// Gambar latar chat dan alert. Hanya ada kalau sudah diunggah dan toggle-nya aktif.
function setChatBgParams(params) {
  if (settings.chatBg && settings.chatBgVer) {
    params.set('bgimg', '1');
    params.set('bgv', settings.chatBgVer);
  }
}

// Template, animasi, dan warna yang sama dipakai chat dan alert.
function addStyleParams(params) {
  params.set('template', settings.template);
  const style = chatStyle();
  params.set('anim', style.anim);
  params.set('dur', style.dur);
  params.set('grad', style.gradient);
  setChatBgParams(params);
  if (style.custom) {
    params.set('custom', '1');
    params.set('accent', style.accent.slice(1));
    params.set('text', style.text.slice(1));
    params.set('bg', style.bg.slice(1));
  }
}

// Pengaturan satu overlay sebagai query string. Pratinjau memakainya langsung, dan OBS mengambilnya dari server
// lewat link tetap (lihat obsUrl), jadi keduanya selalu sama.
// Item running text dikirim sendiri, jadi tiap overlay punya link sendiri. Untuk overlay lain item diabaikan.
function overlayParams(key, item = selectedRunningText()) {
  const params = new URLSearchParams();
  if (key === 'chat') {
    params.set('size', settings.size);
    params.set('max', settings.max);
    params.set('mode', settings.chatMode);
    params.set('hold', settings.chatHold * 1000);
    params.set('names', settings.chatNames);
    params.set('align', settings.chatAlign);
    addStyleParams(params);
    setSoundParams(params, 'chat');
  }
  if (key === 'alerts') {
    params.set('duration', settings.duration * 1000);
    params.set('align', settings.alertAlign);
    addStyleParams(params);
    setSoundParams(params, 'alert');
  }
  if (key === 'gifters' || key === 'tappers') {
    const b = settings.board;
    params.set('board', key);
    params.set('theme', b.theme);
    params.set('pos', b.pos);
    params.set('n', b.n);
    params.set('size', b.size);
    params.set('color', b.color.slice(1));
    params.set('accent', b.accent.slice(1));
    params.set('bg', b.bg.slice(1));
    params.set('bga', b.bga);
    params.set('font', b.font);
    params.set('titleFont', b.titleFont);
    if (b.titleColor) params.set('titleColor', b.titleColor.slice(1));
    const title = key === 'tappers' ? b.titleTap : b.titleGift;
    if (title) params.set('title', title);
  }
  if (key === 'gamer') {
    const g = settings.gamer;
    params.set('tpl', g.tpl);
    params.set('cam', g.cam);
    params.set('camw', g.camw);
    params.set('goal', g.goal);
    params.set('duration', g.duration * 1000);
    if (g.format === 'portrait') params.set('fmt', 'p');
    if (g.format === 'classic') params.set('fmt', 'c');
    if (g.feedChat) params.set('feedchat', '1');
    if (g.accent) params.set('accent', g.accent.slice(1));
    for (const [id, value] of Object.entries(g.texts)) params.set(`x_${id}`, value);
    if (g.hide.length) params.set('hide', g.hide.join(','));
    for (const part of GAMER_PARTS) {
      if (!g.parts[part.id]) params.set(part.id, '0');
      const p = g.pos[g.format][part.id];
      // Mode terpisah: setiap link seukuran bagiannya, jadi posisi dari layout tidak dipakai.
      // Link gabungan di OBS (item.whole) tetap memakai posisinya walaupun panel sedang di mode terpisah.
      if (p && !item?.part && (g.mode !== 'split' || item?.whole)) params.set(`xy_${part.id}`, p.s && p.s !== 1 ? `${p.x},${p.y},${p.s}` : `${p.x},${p.y}`);
      const st = g.style[part.id];
      if (st.acc) params.set(`${part.id}_acc`, st.acc.slice(1));
      if (st.acc2) params.set(`${part.id}_acc2`, st.acc2.slice(1));
      if (st.text) params.set(`${part.id}_tc`, st.text.slice(1));
      if (st.bg) {
        params.set(`${part.id}_bg`, st.bg.slice(1));
        params.set(`${part.id}_bga`, st.bga);
      }
      if (st.font) params.set(`${part.id}_font`, st.font);
      if (st.plain) params.set(`${part.id}_plain`, '1');
      if (st.img) params.set(`${part.id}_img`, st.img);
    }
    // Mode terpisah: link ini hanya menampilkan satu bagian.
    if (item?.part) params.set('only', item.part);
    // Bunyi alert gamer sama dengan suara notifikasi alert.
    setSoundParams(params, 'alert');
  }
  if (key === 'nowplaying') params.set('template', settings.spotifyTemplate);
  if (key === 'youtube') params.set('template', settings.youtubeTemplate);
  // Template custom: warna, font, dan background dari pengaturan Custom di Spotify Studio.
  if ((key === 'nowplaying' && settings.spotifyTemplate === 'custom') || (key === 'youtube' && settings.youtubeTemplate === 'custom')) {
    params.set('bgc', settings.npBgColor.slice(1));
    params.set('tc', settings.npTextColor.slice(1));
    params.set('ac', settings.npAccentColor.slice(1));
    params.set('font', settings.npFont);
    if (settings.npBgVer) {
      params.set('bgimg', '1');
      params.set('bgv', settings.npBgVer);
    }
  }
  if (key === 'nowplaying' || key === 'youtube') {
    params.set('fit', settings.npFit);
    params.set('align', settings.npAlign);
    params.set('width', settings.npWidth);
  }
  if (OVERLAYS[key].source) params.set('source', OVERLAYS[key].source);
  if (key === 'runningtext') {
    params.set('template', item.template);
    params.set('font', item.font);
    params.set('words', item.words);
    params.set('hold', Math.round(item.hold * 1000));
    params.set('size', item.size);
    params.set('color', item.color);
    params.set('anim', item.anim);
    params.set('dir', item.dir);
    params.set('speed', item.speed);
    if (item.orient === 'v') params.set('orient', 'v');
    // Gambar latar hanya untuk overlay yang memilihnya. Gambarnya sama untuk semua overlay running text.
    if (item.bg && settings.runBgVer) {
      params.set('bgimg', '1');
      params.set('bgv', settings.runBgVer);
    }
  }
  // Lirik YT Music memakai font, warna, dan perspektif yang sama dengan lirik Spotify.
  const styleKey = key === 'lyricsyt' ? 'lyrics' : key;
  if (styleKey === 'lyrics') {
    params.set('tpl', settings.lyricsTemplate);
    if (settings.lyricsTemplate === 'kodek') params.set('kbg', settings.lyricsCodeBg ? '1' : '0');
    params.set('font', settings.lyricsFont);
    params.set('color', settings.lyricsColor.slice(1));
    params.set('shadow', settings.lyricsShadow ? '1' : '0');
    params.set('stroke', settings.lyricsStroke ? '1' : '0');
    params.set('strokec', settings.lyricsStrokeColor.slice(1));
    params.set('glow', settings.lyricsGlow ? '1' : '0');
  }
  if (key === 'tts') {
    params.set('chat', settings.ttsChat ? '1' : '0');
    params.set('alert', settings.ttsAlert ? '1' : '0');
    params.set('join', settings.ttsJoin ? '1' : '0');
    params.set('prefix', settings.ttsPrefix ? '1' : '0');
    params.set('rate', settings.ttsRate);
    if (settings.ttsVoice) params.set('voice', settings.ttsVoice);
  }
  // Pembaca komentar dan soundboard tidak tampil di layar, jadi tidak ada perspektif.
  // Overlay gamer memenuhi layar, jadi juga tanpa perspektif.
  if (!['tts', 'soundboard', 'gamer'].includes(key)) {
    const perspKey = OVERLAYS[key].board ? 'boards' : styleKey;
    const persp = key === 'runningtext' ? item.persp : settings.persp[perspKey];
    params.set('rx', persp.rx);
    params.set('ry', persp.ry);
    params.set('pd', persp.depth);
  }
  return params;
}

// Alamat dengan semua pengaturan di dalamnya, untuk pratinjau di panel.
function overlayUrl(key, item) {
  const params = overlayParams(key, item);
  if (overlayKey) params.set('key', overlayKey);
  const query = params.toString();
  return `${location.origin}/overlay/${OVERLAYS[key].file}${query ? `?${query}` : ''}`;
}

// Id overlay di link OBS. Tidak bergantung pada nama, urutan, atau template, jadi link-nya tidak pernah berubah.
function linkId(key, item) {
  if (key === 'runningtext') return `runningtext-${item.id}`;
  return key === 'gamer' && item?.part ? `gamer-${item.part}` : key;
}

// Link untuk OBS: hanya menyebut overlay yang mana. Overlay soundboard tidak punya pengaturan.
function obsUrl(key, item) {
  const params = new URLSearchParams();
  if (key !== 'soundboard') params.set('live', linkId(key, item));
  if (overlayKey) params.set('key', overlayKey);
  return `${location.origin}/overlay/${OVERLAYS[key].file}?${params}`;
}

// Pengaturan semua overlay, dikirim ke server setiap kali pengaturan disimpan.
// Semua bagian gamer selalu ikut, supaya link-nya tetap jalan saat mode atau bagiannya diganti.
function overlayLinks() {
  const links = {};
  const add = (key, item) => { links[linkId(key, item)] = overlayParams(key, item).toString(); };
  for (const key of Object.keys(OVERLAYS)) {
    if (key === 'soundboard') continue;
    if (key === 'runningtext') settings.runningTexts.forEach((item) => add(key, item));
    else add(key, key === 'gamer' ? { whole: true } : undefined);
  }
  for (const part of GAMER_PARTS) add('gamer', { part: part.id });
  return links;
}

// Whether the server asks for a password, and the key OBS overlays need when it does.
let overlayKey = '';
let publicUrl = '';
async function loadSession() {
  try {
    const session = await api('/api/session');
    overlayKey = session.overlayKey || '';
    $('ytPlayerUrl').textContent = `${location.origin}/overlay/player.html${overlayKey ? `?key=${overlayKey}` : ''}`;
    // The player runs in the dock below the panel, so its sound comes from this browser.
    if (overlayKey) {
      dockPlayer = startYouTubePlayer({ element: $('ytDockPlayer'), key: overlayKey, onStatus: renderDock });
      setInterval(updateDockProgress, 500);
    }
    renderYtMode();
    $('logout').hidden = !session.authEnabled;
    // Show the redirect exactly as the server sends it, so it can be copied into Spotify's dashboard.
    publicUrl = session.publicUrl || '';
    $('accountName').textContent = session.username || '-';
    $('accountInitial').textContent = (session.username || 'K').charAt(0).toUpperCase();
    if (session.publicUrl) $('spotifyRedirect').textContent = `${session.publicUrl}/api/spotify/callback`;
  } catch {
    // The panel still works without this; the overlay links just won't carry a key.
  }
}

$('logout').addEventListener('click', async () => {
  await api('/api/logout', {}).catch(() => {});
  location.href = '/login';
});

// ---- Routing: beranda dan satu halaman per kustomisasi ----

function currentRouteName() {
  return location.hash.replace(/^#\/?/, '');
}

function currentView() {
  const name = currentRouteName();
  if (Object.hasOwn(STUDIO_TABS, name)) return 'studio';
  return VIEW_NAMES.includes(name) ? name : 'home';
}

function currentStudioTab() {
  return STUDIO_TABS[currentRouteName()] || 'chat';
}

// Pemutar YT Music siaga di bawah layar. Di YT Music Studio selalu tampil, di halaman lain selama ada lagu.
// Mini player hanya mengubah tampilannya lewat CSS: iframe yang dipindah akan memuat ulang dan memutus lagu.
const DOCK_MINI_KEY = 'dockMini';
let dockHasTrack = false;
let dockMini = readLocal(DOCK_MINI_KEY) === '1';

function updateDock() {
  const hidden = ytMode === 'extension' || !overlayKey || (currentView() !== 'ytmusic' && !dockHasTrack);
  $('dock').hidden = hidden;
  $('dock').classList.toggle('is-mini', dockMini);
  document.body.classList.toggle('has-dock', !hidden);
  document.body.classList.toggle('has-mini', !hidden && dockMini);
  const label = dockMini ? 'Besarkan pemutar' : 'Kecilkan pemutar';
  $('dockMini').title = label;
  $('dockMini').setAttribute('aria-label', label);
}

function route() {
  const view = currentView();
  for (const section of document.querySelectorAll('[data-view]')) {
    section.hidden = section.dataset.view !== view;
  }
  // Di halaman gabungan, hanya satu tab yang tampil.
  const tab = currentStudioTab();
  for (const sub of document.querySelectorAll('[data-subview]')) {
    sub.hidden = sub.dataset.subview !== tab;
  }
  for (const link of document.querySelectorAll('[data-studio-tab]')) {
    link.setAttribute('aria-selected', String(link.dataset.studioTab === tab));
  }
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  // Di HP, menu yang aktif digeser ke tengah supaya selalu terlihat.
  const nav = document.querySelector('.mobile-nav');
  const active = nav?.querySelector('[aria-current="page"]');
  if (active) nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  const label = document.querySelector(`.sidebar [data-nav="${view}"] .nav-label`);
  if (label) $('pageTitle').textContent = label.textContent;
  placeLyricsMenu(view);
  refreshPreview();
  updateDock();
  if (view === 'soundboard') loadSoundboard().catch((err) => toast(err.message));
  if (view === 'streamers') loadStreamers();
}

// ---- Status ----

function renderStatus(status) {
  const state = status.state;
  if (state === 'connecting' && previousState !== 'connecting') {
    for (const key of Object.keys(counts)) counts[key] = 0;
    renderCounts();
  }
  previousState = state;

  $('status').dataset.state = state;
  $('statusText').textContent = status.username && state !== 'idle'
    ? `${STATE_LABEL[state]} · @${status.username}`
    : STATE_LABEL[state] || state;

  const busy = state === 'connecting';
  const connected = state === 'connected';
  $('connect').disabled = busy || connected;
  $('connect').textContent = busy ? 'Menghubungkan…' : 'Hubungkan';
  $('disconnect').disabled = state === 'idle';
  $('error').textContent = status.error || '';

  $('welcomeConnect').disabled = busy || connected;
  $('welcomeConnect').textContent = busy ? 'Menghubungkan…' : 'Hubungkan';
  $('welcomeError').textContent = status.error || '';

  $('liveBadge').textContent = connected ? 'Live' : 'Offline';
  $('liveBadge').className = connected ? 'live-pill' : 'ui-badge';
  $('headerUser').textContent = status.username ? `@${status.username}` : '-';
  $('settingsTikTok').textContent = status.username && state !== 'idle' ? `${STATE_LABEL[state]} · @${status.username}` : STATE_LABEL[state] || state;
  if (!connected) $('viewers').textContent = '0';
  if (status.username && !$('username').value) $('username').value = status.username;
  if (status.username && !$('welcomeUsername').value) $('welcomeUsername').value = status.username;
  renderView(state);
}

// The start card shows until the account is connected, unless the user skips it.
// An error while the dashboard is already open stays on the dashboard.
function renderView(state) {
  const onboarding = !skipWelcome
    && (state === 'idle' || ((state === 'connecting' || state === 'error') && !dashboardShown));
  dashboardShown = !onboarding;
  $('welcome').hidden = !onboarding;
  // Dashboard selalu tampil; kartu sambutan muncul di atasnya sampai akun terhubung.
  $('dashboard').hidden = false;
  // Kartu Koneksi hanya tampil setelah kartu sambutan selesai, supaya formnya tidak ganda.
  $('connectCard').hidden = onboarding;
}

// ---- Spotify ----

function renderSpotify(status) {
  spotifyStatus = status;
  const connected = status.connected;
  if (status.clientId && !$('spotifyClientId').value) $('spotifyClientId').value = status.clientId;
  $('spotifyConnect').disabled = connected || !status.configured;
  $('spotifyConnect').textContent = connected ? 'Terhubung' : 'Hubungkan Spotify';
  $('spotifyDisconnect').disabled = !connected;

  const track = status.nowPlaying;
  let text = 'Belum terhubung';
  if (!status.configured) text = 'Isi Client ID lalu klik Simpan';
  else if (connected && track) text = `${track.playing ? 'Diputar' : 'Dijeda'}: ${track.title}${track.artist ? `, ${track.artist}` : ''}`;
  else if (connected) text = 'Tidak ada lagu yang sedang diputar';
  if (status.error) text = status.error;
  if (connected && status.account) text = `Akun Spotify: ${status.account} · ${text}`;
  $('spotifyText').textContent = text;
  $('spotifyPill').textContent = connected ? 'Spotify terhubung' : 'Spotify belum terhubung';
  $('settingsSpotify').textContent = connected ? 'Terhubung' : 'Belum terhubung';
  renderSummaries();
}

// ---- YT Music (lewat extension Chrome) ----

// Shows the track and the player's state in the dock. Called by the player module on every change.
function renderDock({ state, lastError, needsClick, current }) {
  $('dockNow').textContent = current ? `${current.title}${current.artist ? `, ${current.artist}` : ''}` : 'Belum ada lagu';
  $('dockStatus').textContent = [lastError, `Status: ${state}`].filter(Boolean).join(' ');
  $('dockStart').hidden = !needsClick;
  dockHasTrack = Boolean(current);
  updateDock();
  // The thumbnail of the video that is playing, set only when it changes.
  const thumb = $('dockThumb');
  const src = current?.videoId ? `https://i.ytimg.com/vi/${current.videoId}/mqdefault.jpg` : '';
  if (thumb.dataset.src !== src) {
    thumb.dataset.src = src;
    thumb.src = src;
  }
  thumb.hidden = !src;
  dockNeedsClick = needsClick;
  miniPlayer.update({
    title: current?.title || '',
    artist: current?.artist || '',
    image: src,
    playing: state === 'memutar' || state === 'memuat',
    note: needsClick ? 'Klik Mulai di panel dulu' : lastError,
  });
}

// Progress bar and time in the dock. While the bar is being dragged it isn't moved by the player.
let dockSeeking = false;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

// Jendela mini yang tetap tampil walau browser diminimize.
let dockNeedsClick = false;
const miniPlayer = createMiniPlayer({
  clock,
  getProgress: () => dockPlayer?.progress() ?? { current: 0, duration: 0 },
  onControl: (action) => playerControl(action),
  onSeek: (ratio) => dockPlayer?.seek(ratio),
  onChange: (open) => $('dockPop').setAttribute('aria-pressed', String(open)),
});

function updateDockProgress() {
  if (!dockPlayer) return;
  const { current, duration } = dockPlayer.progress();
  $('dockTime').textContent = `${clock(current)} / ${clock(duration)}`;
  if (!dockSeeking && duration) $('dockSeek').value = String(Math.round((current / duration) * 1000));
}

// Shows the chosen way of playing: the chooser, its hint, the setup steps, and the dock (player mode only).
function renderYtMode() {
  const extension = ytMode === 'extension';
  for (const [id, active] of [['ytModePlayer', !extension], ['ytModeExtension', extension]]) {
    $(id).setAttribute('aria-checked', String(active));
    $(id).setAttribute('aria-selected', String(active));
  }
  $('ytModeHint').textContent = extension
    ? 'Lagu dicari dan diputar di tab music.youtube.com yang terbuka di Chrome. Cukup isi judul dan artis, link tidak perlu.'
    : 'Lagu diputar di player YouTube, di pemutar bawah panel, yang tetap tampil di semua halaman selama ada lagu. Audionya keluar dari browser ini. Tiap lagu di playlist perlu link YouTube.';
  $('ytExtensionSteps').hidden = !extension;
  for (const [id, order] of [['ytOrderPlaylist', 'playlist'], ['ytOrderShuffle', 'shuffle']]) {
    const on = playOrder === order;
    $(id).setAttribute('aria-checked', String(on));
    $(id).setAttribute('aria-selected', String(on));
  }
  $('ytOrderHint').textContent = playOrder === 'shuffle'
    ? 'Lagu diputar acak. Setiap lagu diputar sekali dulu sebelum ada yang diulang. Kalau playlist kosong, acak mengambil dari semua lagu.'
    : 'Lagu diputar dari atas playlist.';
  $('ytPlayerRow').hidden = extension;
  updateDock();
  renderYouTube(youtubeStatus ?? { connected: false, nowPlaying: null });
}

function renderYouTube(status) {
  youtubeStatus = status;
  const track = status.nowPlaying;
  const name = ytMode === 'extension' ? 'Tab YT Music' : 'Player';
  let text = `${name} belum terhubung`;
  if (track) text = `${track.playing ? 'Diputar' : 'Dijeda'}: ${track.title}${track.artist ? `, ${track.artist}` : ''}`;
  else if (status.connected) text = `${name} aktif, belum ada lagu`;
  $('youtubeText').textContent = text;
  $('settingsYouTube').textContent = status.connected ? 'Terhubung' : 'Belum terhubung';
  renderSummaries();
}

// ---- YT Music: playlist, antrian, dan blacklist ----

// Isi library dari server. Setiap perubahan dijawab dengan library lengkap, jadi tampilan sama dengan yang tersimpan.
let library = { playlists: [], blacklist: { songs: [], users: [] } };
let selectedPlaylistId = null;

function selectedPlaylist() {
  return library.playlists.find((playlist) => playlist.id === selectedPlaylistId) ?? null;
}

function setLibrary(data) {
  library = data;
  if (!selectedPlaylist()) selectedPlaylistId = library.playlists[0]?.id ?? null;
  renderLibrary();
}

// Mengirim perubahan ke server. Error ditampilkan lewat toast, dan hasilnya true kalau berhasil.
async function changeLibrary(path, body) {
  try {
    setLibrary(await api(path, body));
    return true;
  } catch (err) {
    toast(err.message);
    return false;
  }
}

function songLabel(song) {
  return song.artist ? `${song.title}, ${song.artist}` : song.title;
}

// Opens the song in YT Music in a new tab: the exact video when the song has a link, otherwise a search.
function songOpenUrl(song) {
  if (song.videoId) return `https://music.youtube.com/watch?v=${song.videoId}`;
  const query = [song.title, song.artist].filter(Boolean).join(' ');
  return `https://music.youtube.com/search?q=${encodeURIComponent(query)}`;
}

// ---- YouTube API di Settings ----

function renderYouTubeKey(info) {
  const from = info.source === 'panel' ? 'dari panel' : 'dari .env';
  $('ytKeyStatus').textContent = info.connected
    ? `Terhubung (${from}): ${info.masked}`
    : 'Belum terhubung. Request dan import playlist tetap jalan lewat halaman YouTube.';
  // Only a key connected here can be removed here; a key in .env belongs to the server.
  $('ytKeyDisconnect').disabled = info.source !== 'panel';
}

api('/api/youtube/key').then(renderYouTubeKey).catch(() => {});

$('ytKeyConnect').addEventListener('click', async () => {
  const key = $('ytKeyInput').value.trim();
  if (!key) {
    toast('Tempel key dulu');
    return;
  }
  $('ytKeyConnect').disabled = true;
  try {
    renderYouTubeKey(await api('/api/youtube/key', { key }));
    $('ytKeyInput').value = '';
    toast('YouTube API terhubung');
  } catch (err) {
    toast(err.message);
  } finally {
    $('ytKeyConnect').disabled = false;
  }
});

$('ytKeyDisconnect').addEventListener('click', async () => {
  if (!window.confirm('Putuskan YouTube API? Import playlist berhenti, dan request dicari lewat halaman YouTube.')) return;
  try {
    renderYouTubeKey(await api('/api/youtube/key/delete', {}));
    toast('YouTube API diputuskan');
  } catch (err) {
    toast(err.message);
  }
});

// Imports a YouTube playlist link into the open playlist. The server skips songs that can't be played outside YouTube.
async function importPlaylist() {
  const playlist = selectedPlaylist();
  if (!playlist) return;
  const input = $('plImportLink');
  const button = $('plImport');
  button.disabled = true;
  button.textContent = 'Mengimpor…';
  try {
    const data = await api(`/api/library/playlists/${playlist.id}/import`, { link: input.value.trim() });
    setLibrary(data);
    input.value = '';
    const { added, replaced, skipped } = data.summary;
    const parts = [`${added} lagu ditambahkan`];
    if (replaced) parts.push(`${replaced} diganti versi lain`);
    if (skipped) parts.push(`${skipped} dilewati`);
    toast(parts.join(', '));
  } catch (err) {
    toast(err.message);
  } finally {
    button.disabled = false;
    button.textContent = 'Import playlist';
  }
}

// Plays a playlist song on the player page. Errors (such as the player page not being open) show in a toast.
async function playSong(playlistId, songId) {
  try {
    await api('/api/player/play', { playlistId, songId });
    toast('Lagu diputar di player');
  } catch (err) {
    toast(err.message);
  }
}

async function playerControl(action) {
  try {
    await api('/api/player/control', { action });
  } catch (err) {
    toast(err.message);
  }
}

async function playNextFromQueue() {
  try {
    renderQueue(await api('/api/queue/play-next', {}));
    toast('Lagu berikutnya dikirim ke YT Music');
  } catch (err) {
    toast(err.message);
  }
}

function emptyItem(text) {
  const li = document.createElement('li');
  li.className = 'empty';
  li.textContent = text;
  return li;
}

// Satu baris lagu. openHref, onPlay, onQueue, dan onRemove boleh kosong, supaya tombolnya tidak muncul.
function libRow(label, { openHref, onPlay, onQueue, onRemove }) {
  const li = document.createElement('li');
  li.className = 'lib-item';
  const text = document.createElement('span');
  text.className = 'lib-text';
  text.textContent = label;
  const actions = document.createElement('div');
  actions.className = 'lib-actions';
  if (openHref) {
    const open = document.createElement('a');
    open.className = 'btn ghost small';
    open.href = openHref;
    open.target = '_blank';
    open.rel = 'noopener';
    open.textContent = 'Buka di YT Music';
    actions.append(open);
  }
  if (onPlay) {
    const play = document.createElement('button');
    play.className = 'btn small';
    play.type = 'button';
    play.textContent = 'Putar';
    play.addEventListener('click', onPlay);
    actions.append(play);
  }
  if (onQueue) {
    const queue = document.createElement('button');
    queue.className = 'btn small';
    queue.type = 'button';
    queue.textContent = 'Antrikan';
    queue.addEventListener('click', onQueue);
    actions.append(queue);
  }
  if (onRemove) {
    const remove = document.createElement('button');
    remove.className = 'btn ghost danger small';
    remove.type = 'button';
    remove.textContent = 'Hapus';
    remove.addEventListener('click', onRemove);
    actions.append(remove);
  }
  li.append(text, actions);
  return li;
}

function renderLibrary() {
  renderPlaylistList();
  renderPlaylistDetail();
  renderSearch();
  renderBlacklist();
}

function renderPlaylistList() {
  const list = $('plList');
  list.replaceChildren();
  if (!library.playlists.length) {
    list.append(emptyItem('Belum ada playlist.'));
    return;
  }
  for (const playlist of library.playlists) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lib-item';
    button.setAttribute('aria-current', String(playlist.id === selectedPlaylistId));
    const name = document.createElement('span');
    name.className = 'lib-text';
    name.textContent = playlist.name;
    const count = document.createElement('small');
    count.textContent = `${playlist.songs.length} lagu`;
    button.append(name, count);
    button.addEventListener('click', () => {
      selectedPlaylistId = playlist.id;
      renderLibrary();
    });
    li.append(button);
    list.append(li);
  }
}

function renderPlaylistDetail() {
  const playlist = selectedPlaylist();
  $('plEmpty').hidden = Boolean(playlist);
  $('plDetail').hidden = !playlist;
  if (!playlist) return;
  $('plName').textContent = playlist.name;
  $('plCount').textContent = `${playlist.songs.length} lagu`;
  $('plQueueAll').disabled = playlist.songs.length === 0;
  const list = $('plSongs');
  list.replaceChildren();
  if (!playlist.songs.length) {
    list.append(emptyItem('Belum ada lagu di playlist ini.'));
    return;
  }
  playlist.songs.forEach((song, index) => {
    list.append(libRow(`${index + 1}. ${songLabel(song)}`, {
      openHref: songOpenUrl(song),
      onPlay: () => playSong(playlist.id, song.id),
      onQueue: () => queueSong(playlist.id, song.id),
      onRemove: () => changeLibrary(`/api/library/playlists/${playlist.id}/songs/${song.id}/delete`, {}),
    }));
  });
}

// Pencarian di semua playlist. Hasilnya muncul di atas daftar lagu.
function renderSearch() {
  const query = $('plSearch').value.trim().toLowerCase();
  const list = $('plResults');
  list.hidden = !query;
  list.replaceChildren();
  if (!query) return;
  const matches = library.playlists.flatMap((playlist) => playlist.songs
    .filter((song) => songLabel(song).toLowerCase().includes(query))
    .map((song) => ({ playlist, song })));
  if (!matches.length) {
    list.append(emptyItem('Tidak ada lagu yang cocok.'));
    return;
  }
  for (const { playlist, song } of matches) {
    list.append(libRow(`${songLabel(song)} · ${playlist.name}`, {
      openHref: songOpenUrl(song),
      onPlay: () => playSong(playlist.id, song.id),
      onQueue: () => queueSong(playlist.id, song.id),
    }));
  }
}

function renderBlacklist() {
  renderBlockList($('blSongs'), library.blacklist.songs, 'song');
  renderBlockList($('blUsers'), library.blacklist.users, 'user');
}

function renderBlockList(list, entries, type) {
  list.replaceChildren();
  if (!entries.length) {
    list.append(emptyItem('Kosong.'));
    return;
  }
  for (const value of entries) {
    list.append(libRow(value, {
      onRemove: () => changeLibrary('/api/library/blacklist/delete', { type, value }),
    }));
  }
}

async function createPlaylist() {
  const input = $('plNewName');
  if (!await changeLibrary('/api/library/playlists', { name: input.value.trim() })) return;
  input.value = '';
  selectedPlaylistId = library.playlists.at(-1).id;
  renderLibrary();
}

async function renamePlaylist() {
  const playlist = selectedPlaylist();
  if (!playlist) return;
  const name = window.prompt('Nama baru untuk playlist', playlist.name);
  if (name === null) return;
  await changeLibrary(`/api/library/playlists/${playlist.id}/rename`, { name: name.trim() });
}

async function deletePlaylist() {
  const playlist = selectedPlaylist();
  if (!playlist) return;
  if (!window.confirm(`Hapus playlist "${playlist.name}" beserta isinya?`)) return;
  await changeLibrary(`/api/library/playlists/${playlist.id}/delete`, {});
}

async function addSong() {
  const playlist = selectedPlaylist();
  if (!playlist) return;
  const title = $('plTitle').value.trim();
  const artist = $('plArtist').value.trim();
  const link = $('plLink').value.trim();
  let data;
  try {
    data = await api(`/api/library/playlists/${playlist.id}/songs`, { title, artist, link });
  } catch (err) {
    toast(err.message);
    return;
  }
  setLibrary(data);
  // The pasted link was blocked by its owner, so the server saved another upload of the song.
  if (data.replaced) toast(`Link asli diblokir pemiliknya, diganti: ${data.replaced.title}`);
  $('plTitle').value = '';
  $('plArtist').value = '';
  $('plLink').value = '';
  $('plTitle').focus();
}

// Satu lagu dari playlist masuk ke antrean, sama seperti request dari chat.
async function queueSong(playlistId, songId) {
  try {
    renderQueue(await api(`/api/library/playlists/${playlistId}/songs/${songId}/queue`, {}));
    toast('Lagu masuk antrean');
  } catch (err) {
    toast(err.message);
  }
}

async function queuePlaylist() {
  const playlist = selectedPlaylist();
  if (!playlist) return;
  try {
    renderQueue(await api(`/api/library/playlists/${playlist.id}/queue`, {}));
    toast(`${playlist.songs.length} lagu masuk antrean`);
  } catch (err) {
    toast(err.message);
  }
}

async function addBlocked(type, inputId) {
  const input = $(inputId);
  if (!await changeLibrary('/api/library/blacklist', { type, value: input.value.trim() })) return;
  input.value = '';
}

// Tiga bagian di kartu YT Music: Playlist, Song Requests, dan Blacklist.
function bindYouTubeTabs() {
  const tabs = document.querySelectorAll('.js-yt-tab');
  const show = (name) => {
    for (const tab of tabs) tab.setAttribute('aria-selected', String(tab.dataset.tab === name));
    for (const pane of document.querySelectorAll('[data-ytpane]')) pane.hidden = pane.dataset.ytpane !== name;
  };
  for (const tab of tabs) tab.addEventListener('click', () => show(tab.dataset.tab));
}

function bindLibrary() {
  bindYouTubeTabs();
  $('plCreate').addEventListener('click', createPlaylist);
  $('plNewName').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') createPlaylist();
  });
  $('plSearch').addEventListener('input', renderSearch);
  $('plQueueAll').addEventListener('click', queuePlaylist);
  $('plRename').addEventListener('click', renamePlaylist);
  $('plDelete').addEventListener('click', deletePlaylist);
  $('plAddSong').addEventListener('click', addSong);
  $('plImport').addEventListener('click', importPlaylist);
  $('plImportLink').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') importPlaylist();
  });
  for (const id of ['plTitle', 'plArtist', 'plLink']) {
    $(id).addEventListener('keydown', (event) => {
      if (event.key === 'Enter') addSong();
    });
  }
  $('blSongAdd').addEventListener('click', () => addBlocked('song', 'blSongInput'));
  $('blSongInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') addBlocked('song', 'blSongInput');
  });
  $('blUserAdd').addEventListener('click', () => addBlocked('user', 'blUserInput'));
  $('blUserInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') addBlocked('user', 'blUserInput');
  });
  $('dockStart').addEventListener('click', () => dockPlayer?.unlock());
  for (const [id, order] of [['ytOrderPlaylist', 'playlist'], ['ytOrderShuffle', 'shuffle']]) {
    $(id).addEventListener('click', async () => {
      try {
        const data = await api('/api/music/playorder', { order });
        playOrder = data.playOrder;
        renderYtMode();
      } catch (err) {
        toast(err.message);
      }
    });
  }
  $('plPlayAll').addEventListener('click', async () => {
    const playlist = selectedPlaylist();
    if (!playlist) return;
    try {
      await api('/api/player/start-playlist', { playlistId: playlist.id });
      toast(`Playlist ${playlist.name} mulai diputar`);
    } catch (err) {
      toast(err.message);
    }
  });
  $('dockSeek').addEventListener('input', () => {
    dockSeeking = true;
  });
  $('dockSeek').addEventListener('change', () => {
    dockPlayer?.seek(Number($('dockSeek').value) / 1000);
    dockSeeking = false;
  });
  $('dockVolume').addEventListener('input', () => dockPlayer?.setVolume(Number($('dockVolume').value)));
  $('dockPop').hidden = !miniPlayerSupported;
  $('dockPop').addEventListener('click', () => {
    // Klik ini sekaligus mengizinkan suara, supaya tidak perlu kembali ke panel untuk klik Mulai.
    if (dockNeedsClick) dockPlayer?.unlock();
    miniPlayer.toggle().catch(() => toast('Mini player tidak bisa dibuka di browser ini'));
  });
  $('dockMini').addEventListener('click', () => {
    dockMini = !dockMini;
    writeLocal(DOCK_MINI_KEY, dockMini ? '1' : '0');
    updateDock();
  });
  $('dockVideoToggle').addEventListener('click', () => $('dockVideo').classList.toggle('quiet'));
  for (const [id, mode] of [['ytModePlayer', 'player'], ['ytModeExtension', 'extension']]) {
    $(id).addEventListener('click', async () => {
      try {
        const data = await api('/api/music/ytmode', { mode });
        ytMode = data.ytMode;
        playOrder = data.playOrder;
        renderYtMode();
        toast(ytMode === 'extension' ? 'Lagu diputar lewat tab YT Music' : 'Lagu diputar lewat player YouTube');
      } catch (err) {
        toast(err.message);
      }
    });
  }
  $('ytPlayerCopy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('ytPlayerUrl').textContent);
      toast('Link player disalin');
    } catch {
      toast('Gagal menyalin, salin manual dari teks di atas');
    }
  });
  $('ytPrev').addEventListener('click', () => playerControl('prev'));
  $('ytToggle').addEventListener('click', () => playerControl('toggle'));
  $('ytNext').addEventListener('click', () => playerControl('next'));
  $('ytPlayNext').addEventListener('click', playNextFromQueue);
  $('dockPrev').addEventListener('click', () => playerControl('prev'));
  $('dockToggle').addEventListener('click', () => playerControl('toggle'));
  $('dockNext').addEventListener('click', () => playerControl('next'));
  $('ytQueueClear').addEventListener('click', async () => {
    try {
      renderQueue(await api('/api/queue/clear', {}));
    } catch (err) {
      toast(err.message);
    }
  });
}

// ---- Antrean request dari chat ----

// Antrean dipakai bersama, jadi halaman Spotify dan YT Music menampilkan daftar yang sama.
function renderQueue(items) {
  for (const list of [$('queueList'), $('ytQueueList')]) fillQueue(list, items);
}

function fillQueue(list, items) {
  list.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Belum ada permintaan.';
    list.append(empty);
    return;
  }
  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'queue-item';

    const text = document.createElement('div');
    text.className = 'feed-text';
    const song = document.createElement('strong');
    song.textContent = `${index + 1}. ${item.song}`;
    const who = document.createElement('span');
    who.textContent = item.nickname;
    text.append(song, who);
    if (item.note) {
      const note = document.createElement('span');
      note.textContent = item.note;
      text.append(note);
    }

    const done = document.createElement('button');
    done.className = 'btn small';
    done.type = 'button';
    done.textContent = 'Selesai';
    done.addEventListener('click', async () => {
      try {
        renderQueue(await api(`/api/queue/${encodeURIComponent(item.id)}/done`, {}));
      } catch (err) {
        toast(err.message);
      }
    });

    li.append(text, done);
    list.append(li);
  });
}

// ---- Stats and feed ----

function renderCounts() {
  for (const [key, value] of Object.entries(counts)) {
    document.querySelector(`[data-count="${key}"]`).textContent = value.toLocaleString('id-ID');
  }
}

function avatarNode(user) {
  if (user.avatar) {
    const img = document.createElement('img');
    img.className = 'avatar';
    img.src = user.avatar;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    return img;
  }
  const initial = document.createElement('span');
  initial.className = 'avatar';
  initial.textContent = (user.nickname || '?').charAt(0).toUpperCase();
  return initial;
}

function addFeed(msg) {
  const feed = $('feed');
  feed.querySelector('.empty')?.remove();

  const item = document.createElement('li');

  const text = document.createElement('div');
  text.className = 'feed-text';
  const name = document.createElement('strong');
  name.textContent = msg.user.nickname;
  const detail = document.createElement('span');
  detail.textContent = FEED_TEXT[msg.type](msg);
  text.append(name, detail);

  const badge = document.createElement('span');
  badge.className = `badge ${msg.type}`;
  badge.textContent = msg.type;

  item.append(avatarNode(msg.user), text, badge);
  if (msg.type === 'gift') $('lastGift').textContent = `${msg.user.nickname} • ${msg.gift.name} x${msg.gift.count}`;
  feed.prepend(item);
  while (feed.children.length > FEED_MAX) feed.lastElementChild.remove();
}

// ---- Beranda: ringkasan kartu kustomisasi ----

function renderSummaries() {
  renderActiveTemplate();
  const spotifyOn = spotifyStatus?.connected;
  $('spotifySummary').textContent = `Sumber: Spotify · ${spotifyOn ? 'Spotify terhubung' : 'Spotify belum terhubung'}`;
  const youtubeOn = youtubeStatus?.connected;
  $('youtubeSummary').textContent = `Sumber: YT Music · ${youtubeOn ? 'YT Music terhubung' : 'YT Music belum terhubung'}`;
}

// Nama, deskripsi, warna, dan gambar template yang dipilih diambil dari kartu di Template Studio,
// jadi tampilannya sama dengan kartu yang diklik.
function renderActiveTemplate() {
  const card = document.querySelector(`#chatGrid [data-template="${settings.template}"]`);
  const info = card?.querySelector('.mt-2.px-1');
  const name = info?.querySelector('.font-extrabold')?.textContent
    ?? CHAT_TEMPLATES.find((t) => t.id === settings.template)?.label
    ?? 'Template lama';
  const desc = info?.querySelector('.opacity-50')?.textContent ?? '';
  for (const id of ['activeTemplateName', 'dashTemplateName', 'detailName', 'crumbTemplate', 'spotifyChatName', 'youtubeChatName']) {
    $(id).textContent = name;
  }
  for (const id of ['dashTemplateDesc', 'featuredDesc']) $(id).textContent = desc;
  const colors = info?.querySelector('.mt-1.flex.gap-1');
  $('activeTemplateColors').replaceChildren(...(colors ? [...colors.children].map((dot) => dot.cloneNode(true)) : []));
  const art = card?.querySelector('.aspect-\\[16\\/10\\]');
  $('featuredArt').replaceChildren(...(art ? [art.cloneNode(true)] : []));
}

// ---- Link dan pratinjau ----

// Running text punya satu kartu per overlay. Overlay lain hanya punya satu kartu.
function renderLinks() {
  for (const wrap of document.querySelectorAll('[data-link]')) {
    wrap.replaceChildren();
    const key = wrap.dataset.link;
    let targets = [{ item: null, label: OVERLAYS[key].label }];
    if (key === 'runningtext') targets = settings.runningTexts.map((item) => ({ item, label: item.name.trim() || 'Running text' }));
    // Mode terpisah: satu kartu link untuk setiap bagian yang sudah ditambahkan.
    if (key === 'gamer' && settings.gamer.mode === 'split') {
      targets = GAMER_PARTS
        .filter((part) => settings.gamer.parts[part.id] && !(part.id === 'cam' && settings.gamer.cam === 'off'))
        .map((part) => ({ item: { part: part.id }, label: `Gamer: ${part.label}` }));
      if (!targets.length) {
        const empty = document.createElement('p');
        empty.className = 'hint';
        empty.textContent = 'Belum ada bagian yang ditambahkan. Tambahkan bagian di kartu Bagian overlay.';
        wrap.append(empty);
      }
    }

    for (const { item, label: name } of targets) {
      const url = obsUrl(key, item);

      const card = document.createElement('div');
      card.className = 'link';

      const top = document.createElement('div');
      top.className = 'link-top';
      const label = document.createElement('b');
      label.textContent = name;

      const actions = document.createElement('div');
      actions.className = 'link-actions';
      const copy = document.createElement('button');
      copy.className = 'btn small';
      copy.type = 'button';
      copy.textContent = 'Salin';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(url);
          toast(`Link ${name} disalin`);
        } catch {
          toast('Gagal menyalin, salin manual dari teks di bawah');
        }
      });
      const open = document.createElement('a');
      open.className = 'btn small';
      open.href = url;
      open.target = '_blank';
      open.rel = 'noopener';
      open.textContent = 'Buka';
      actions.append(copy, open);
      top.append(label, actions);

      const code = document.createElement('code');
      code.textContent = url;

      card.append(top, code);
      // Gamer Studio: ukuran Browser Source yang pas. Mode terpisah memakai ukuran bagian, bukan ukuran layout.
      if (key === 'gamer') {
        const g = settings.gamer;
        const size = item?.part
          ? gamerSoloCanvas(item.part, { format: g.format, camw: g.camw, alertImg: Boolean(g.style.alerts.img) })
          : gamerFormat(g.format);
        const hint = document.createElement('p');
        hint.className = 'hint';
        hint.textContent = `Ukuran Browser Source: ${size.w} × ${size.h}. Kalau angka ini berubah, sesuaikan juga di OBS.`;
        card.append(hint);
      }
      wrap.append(card);
    }
  }
}

// Setiap pratinjau di halaman yang sedang terbuka dimuat ulang dengan pengaturan terbaru.
// Pratinjau running text menampilkan overlay yang sedang dipilih.
function refreshPreview() {
  for (const frame of document.querySelectorAll('[data-view]:not([hidden]) [data-frame]')) {
    // Pratinjau di tab yang tidak tampil tidak perlu dimuat. Tab itu dimuat saat dibuka.
    if (frame.closest('[data-subview][hidden]')) continue;
    // data-demo: the preview shows sample rows, so the look can be checked before a live starts.
    // data-edit: bagian overlay bisa di-drag di pratinjau (Gamer Studio).
    frame.src = overlayUrl(frame.dataset.frame)
      + (frame.dataset.demo ? '&demo=1' : '') + (frame.dataset.edit ? '&edit=1' : '');
  }
}

function refreshPreviewSoon() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(refreshPreview, 300);
}

// The overlays are sized for 1920×1080, so each preview scales that canvas to fit its card.
function fitStages() {
  for (const stage of document.querySelectorAll('.stage')) {
    stage.style.setProperty('--scale', stage.clientWidth / (Number(stage.dataset.canvasW) || PREVIEW_WIDTH));
  }
}

// ---- Template chat dan alert ----

// Kartu template ada di HTML (Template Studio). Di sini hanya dipasang klik dan penanda pilihan.
function bindChatCards() {
  for (const card of document.querySelectorAll('#chatGrid [data-template]')) {
    card.addEventListener('click', () => selectTemplate(card.dataset.template));
  }
}

function markChatCards() {
  for (const card of document.querySelectorAll('#chatGrid [data-template]')) {
    const on = card.dataset.template === settings.template;
    card.setAttribute('aria-checked', String(on));
    const art = card.querySelector('.aspect-\\[16\\/10\\]');
    for (const cls of ['ring-2', 'ring-black', 'scale-[1.02]']) art?.classList.toggle(cls, on);
  }
}

// Contoh chat di Template Studio memakai template dan pengaturan yang sedang dipilih.
function renderSample() {
  const sample = $('chatSample');
  sample.className = `chat tpl-${settings.template}${settings.chatNames === 'top' ? ' names-top' : ''}`;
  applyStyle(sample, chatStyle());
  const bgParams = new URLSearchParams();
  setChatBgParams(bgParams);
  applyOverlayBg(sample, bgParams, 'chat');
  sample.replaceChildren(...SAMPLE_CHAT.map((line) => chatRow(line)));
}

function selectTemplate(id) {
  const template = CHAT_TEMPLATES.find((t) => t.id === id);
  settings.template = id;
  saveSettings();
  markChatCards();
  renderSample();
  renderLinks();
  renderSummaries();
  refreshPreview();
  toast(`Template ${template.label} dipakai`);
}

// ---- Settings ----

function bindSetting(id, key, outputId) {
  const input = $(id);
  const output = $(outputId);
  input.value = settings[key];
  output.textContent = settings[key];

  input.addEventListener('input', () => {
    settings[key] = Number(input.value);
    output.textContent = settings[key];
    saveSettings();
    renderLinks();
    renderSummaries();
    refreshPreviewSoon();
  });
}

// ---- Running text: template, daftar kata, dan warna. Lama dan ukuran memakai bindSetting. ----

// Kartu template dibuat dari daftar bersama. Contoh teks memakai warna dan font overlay yang dipilih.
function renderRunningTemplates() {
  const grid = $('runningGrid');
  grid.replaceChildren();
  const item = selectedRunningText();
  for (const template of RUNNING_TEXT_TEMPLATES) {
    const on = item.template === template.id;
    const card = document.createElement('button');
    card.className = `ui-option${on ? ' is-on' : ''}`;
    card.type = 'button';
    card.dataset.template = template.id;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(on));

    const thumb = document.createElement('div');
    thumb.className = 'h-16 rounded-[10px] bg-black flex items-center justify-center overflow-hidden';
    const sample = document.createElement('span');
    sample.className = `rt-word rt-${template.id}`;
    sample.style.fontSize = '26px';
    sample.style.setProperty('--rt-color', item.color);
    const fontStyle = runningTextFontStyle(item.font);
    if (fontStyle) Object.assign(sample.style, fontStyle);
    sample.textContent = 'Giveaway';
    thumb.append(sample);

    const name = document.createElement('div');
    name.className = 'mt-2 text-[12px] font-bold';
    name.textContent = template.label;
    const desc = document.createElement('div');
    desc.className = 'text-[10px] opacity-60';
    desc.textContent = template.desc;

    card.append(thumb, name, desc);
    card.addEventListener('click', () => selectRunningTemplate(template.id));
    grid.append(card);
  }
}

// Mengubah satu overlay yang dipilih, lalu menyimpan dan memperbarui link serta pratinjau.
function updateRunningText(patch) {
  Object.assign(selectedRunningText(), patch);
  saveSettings();
  renderLinks();
  refreshPreviewSoon();
}

function selectRunningTemplate(id) {
  const template = RUNNING_TEXT_TEMPLATES.find((t) => t.id === id);
  updateRunningText({ template: id });
  renderRunningTemplates();
  renderRunningMode();
  refreshPreview();
  toast(`Template ${template.label} dipakai`);
}

// Daftar overlay: satu tombol per overlay. Yang dipilih menentukan isi form dan pratinjau.
// Pilihan animasi kata untuk overlay yang sedang dipilih. Pratinjau di halaman ikut berubah.
function renderRunningAnims() {
  const wrap = $('runningAnim');
  wrap.replaceChildren();
  const current = selectedRunningText().anim;
  for (const anim of RUNNING_ANIMATIONS) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(current === anim.id));
    chip.textContent = anim.label;
    chip.addEventListener('click', () => {
      updateRunningText({ anim: anim.id });
      renderRunningAnims();
    });
    wrap.append(chip);
  }
}

// Orientasi berlaku untuk semua template. Label arah ikut berubah saat vertikal.
function renderRunningOrients() {
  const wrap = $('runningOrient');
  wrap.replaceChildren();
  const current = selectedRunningText().orient;
  for (const orient of RUNNING_ORIENTATIONS) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(current === orient.id));
    chip.textContent = orient.label;
    chip.addEventListener('click', () => {
      updateRunningText({ orient: orient.id });
      renderRunningOrients();
      renderRunningDirs();
    });
    wrap.append(chip);
  }
}

function renderRunningDirs() {
  const wrap = $('runningDir');
  wrap.replaceChildren();
  const item = selectedRunningText();
  const current = item.dir;
  const vertical = item.orient === 'v';
  for (const dir of RUNNING_DIRECTIONS) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(current === dir.id));
    chip.textContent = vertical ? RUNNING_DIRECTION_LABELS_V[dir.id] : dir.label;
    chip.addEventListener('click', () => {
      updateRunningText({ dir: dir.id });
      renderRunningDirs();
    });
    wrap.append(chip);
  }
}

// Template Berjalan punya arah dan kecepatan sendiri. Template lain memakai jeda dan animasi per kata.
function renderRunningMode() {
  const item = selectedRunningText();
  const ticker = isRunningTicker(item.template);
  $('runningTickerField').hidden = !ticker;
  $('runningAnimField').hidden = ticker;
  $('runningHoldField').hidden = ticker;
  $('runningSpeed').value = item.speed;
  $('runningSpeedOut').textContent = item.speed;
  renderRunningAnims();
  renderRunningOrients();
  renderRunningDirs();
}

function renderRunningList() {
  const list = $('runningList');
  list.replaceChildren();
  for (const item of settings.runningTexts) {
    const on = item.id === settings.runningSelected;
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(on));
    chip.textContent = item.name.trim() || 'Running text';
    chip.addEventListener('click', () => selectRunningText(item.id));
    list.append(chip);
  }
  $('runningAdd').disabled = settings.runningTexts.length >= RUNNING_MAX;
  $('runningRemove').disabled = settings.runningTexts.length <= 1;
}

// Mengisi semua kontrol running text dari overlay yang dipilih.
function renderRunningText() {
  const item = selectedRunningText();
  $('runningName').value = item.name;
  $('runningFont').value = item.font;
  $('runningWords').value = item.words;
  $('runningHold').value = item.hold;
  $('runningHoldOut').textContent = item.hold;
  $('runningSize').value = item.size;
  $('runningSizeOut').textContent = item.size;
  $('runningColor').value = item.color;
  $('runningBg').checked = item.bg;
  renderPerspective('runningtext');
  renderRunningTemplates();
  renderRunningMode();
  renderRunningList();
}

function selectRunningText(id) {
  settings.runningSelected = id;
  saveSettings();
  renderRunningText();
  refreshPreview();
}

function addRunningText() {
  if (settings.runningTexts.length >= RUNNING_MAX) return;
  const item = newRunningText(`Running text ${settings.runningTexts.length + 1}`);
  settings.runningTexts.push(item);
  settings.runningSelected = item.id;
  saveSettings();
  renderRunningText();
  renderLinks();
  refreshPreview();
  toast('Overlay running text baru dibuat');
}

// Link OBS overlay yang dihapus berhenti bekerja, jadi minta konfirmasi dulu.
function removeRunningText() {
  if (settings.runningTexts.length <= 1) return;
  const item = selectedRunningText();
  if (!window.confirm(`Hapus overlay "${item.name}"? Browser Source di OBS yang memakai linknya akan berhenti.`)) return;
  const index = settings.runningTexts.indexOf(item);
  settings.runningTexts.splice(index, 1);
  settings.runningSelected = settings.runningTexts[Math.max(0, index - 1)].id;
  saveSettings();
  renderRunningText();
  renderLinks();
  refreshPreview();
  toast('Overlay running text dihapus');
}

function bindRunningText() {
  const font = $('runningFont');
  for (const f of RUNNING_TEXT_FONTS) font.append(new Option(f.label, f.id));
  font.addEventListener('change', () => {
    updateRunningText({ font: font.value });
    renderRunningTemplates();
  });

  const name = $('runningName');
  name.addEventListener('input', () => {
    selectedRunningText().name = name.value;
    saveSettings();
    renderRunningList();
    renderLinks();
  });

  const words = $('runningWords');
  words.addEventListener('input', () => updateRunningText({ words: words.value }));

  const hold = $('runningHold');
  hold.addEventListener('input', () => {
    $('runningHoldOut').textContent = hold.value;
    updateRunningText({ hold: Number(hold.value) });
  });

  const size = $('runningSize');
  size.addEventListener('input', () => {
    $('runningSizeOut').textContent = size.value;
    updateRunningText({ size: Number(size.value) });
  });

  const color = $('runningColor');
  color.addEventListener('input', () => {
    updateRunningText({ color: color.value });
    renderRunningTemplates();
  });

  $('runningBg').addEventListener('change', () => {
    updateRunningText({ bg: $('runningBg').checked });
    renderOverlayBg();
  });

  const speed = $('runningSpeed');
  speed.addEventListener('input', () => {
    $('runningSpeedOut').textContent = speed.value;
    updateRunningText({ speed: Number(speed.value) });
  });

  $('runningAdd').addEventListener('click', addRunningText);
  $('runningRemove').addEventListener('click', removeRunningText);

  renderRunningText();
}

// ---- Suara notifikasi chat dan alert ----
// Tiap overlay punya suaranya sendiri. Pilihannya: mati, bawaan (Ding, Pop, Chime), atau suara sendiri yang diunggah.
const SOUND_SLOTS = {
  chat: { key: 'chatSnd', vol: 'chatSndVol', ver: 'chatSndVer', chips: 'chatSndChips', volume: 'chatSndVolume', volumeOut: 'chatSndVolumeOut', file: 'chatSndFile', remove: 'chatSndRemove', test: 'chatSndTest', status: 'chatSndStatus' },
  alert: { key: 'alertSnd', vol: 'alertSndVol', ver: 'alertSndVer', chips: 'alertSndChips', volume: 'alertSndVolume', volumeOut: 'alertSndVolumeOut', file: 'alertSndFile', remove: 'alertSndRemove', test: 'alertSndTest', status: 'alertSndStatus' },
};
const SOUND_MAX_BYTES = 1024 * 1024;

// Parameter suara untuk link OBS. Suara sendiri hanya dikirim kalau sudah diunggah (versinya ikut, agar OBS memuat yang baru).
function setSoundParams(params, slot) {
  const ids = SOUND_SLOTS[slot];
  params.set('snd', settings[ids.key]);
  params.set('sndvol', settings[ids.vol]);
  if (settings[ids.key] === 'custom' && settings[ids.ver]) params.set('sndv', settings[ids.ver]);
}

function renderSoundSlot(slot) {
  const ids = SOUND_SLOTS[slot];
  const wrap = $(ids.chips);
  wrap.replaceChildren();
  for (const sound of NOTIFY_SOUNDS) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(settings[ids.key] === sound.id));
    chip.textContent = sound.label;
    chip.addEventListener('click', () => {
      settings[ids.key] = sound.id;
      changedSound(slot);
    });
    wrap.append(chip);
  }
  $(ids.volume).value = settings[ids.vol];
  $(ids.volumeOut).textContent = `${settings[ids.vol]}%`;
  $(ids.remove).disabled = !settings[ids.ver];
  $(ids.status).textContent = settings[ids.key] === 'custom' && !settings[ids.ver]
    ? 'Belum ada suara sendiri. Unggah file MP3, WAV, atau OGG.'
    : '';
}

function changedSound(slot) {
  saveSettings();
  renderSoundSlot(slot);
  renderLinks();
  refreshPreviewSoon();
}

function bindSoundSlots() {
  for (const slot of Object.keys(SOUND_SLOTS)) {
    const ids = SOUND_SLOTS[slot];
    $(ids.volume).addEventListener('input', () => {
      settings[ids.vol] = Number($(ids.volume).value);
      changedSound(slot);
    });

    $(ids.file).addEventListener('change', async (event) => {
      const picked = event.target.files?.[0];
      event.target.value = '';
      if (!picked) return;
      if (picked.size > SOUND_MAX_BYTES) return toast('Suara terlalu besar, maksimal 1 MB');
      try {
        await soundRequest(`/api/overlay-sound/${slot}`, {
          method: 'POST',
          headers: { 'Content-Type': picked.type || 'application/octet-stream' },
          body: picked,
        });
        // A new version makes OBS load the new file. The upload also selects it, so it plays at once.
        settings[ids.ver] = Date.now();
        settings[ids.key] = 'custom';
        changedSound(slot);
        toast('Suara diunggah');
      } catch (err) {
        toast(err.message);
      }
    });

    $(ids.remove).addEventListener('click', async () => {
      try {
        await soundRequest(`/api/overlay-sound/${slot}`, { method: 'DELETE' });
        settings[ids.ver] = 0;
        if (settings[ids.key] === 'custom') settings[ids.key] = 'off';
        changedSound(slot);
        toast('Suara sendiri dihapus');
      } catch (err) {
        toast(err.message);
      }
    });

    // Tombol coba memutar suara di browser panel, jadi bisa dicek sebelum dipakai di OBS.
    $(ids.test).addEventListener('click', () => {
      if (settings[ids.key] === 'off') return toast('Pilih suara dulu, atau ubah dari Mati');
      const url = settings[ids.ver] ? `/api/overlay-sound/${slot}?v=${settings[ids.ver]}` : '';
      playNotify(settings[ids.key], settings[ids.vol], url);
    });

    renderSoundSlot(slot);
  }
}

// ---- Gambar latar chat, alert, dan running text ----
// Chat dan alert memakai satu gambar (chatBgVer). Semua overlay running text memakai satu gambar (runBgVer),
// dan tiap overlay memilih sendiri lewat kotak "Pakai gambar latar".
const OVERLAY_BG = {
  chat: { ver: 'chatBgVer', preview: 'chatBgPreview', file: 'chatBgFile', remove: 'chatBgRemove' },
  running: { ver: 'runBgVer', preview: 'runBgPreview', file: 'runBgFile', remove: 'runBgRemove' },
};
const OVERLAY_BG_MAX_BYTES = 3 * 1024 * 1024;

function renderOverlayBg() {
  $('chatBg').checked = settings.chatBg;
  for (const [slot, ids] of Object.entries(OVERLAY_BG)) {
    const ver = settings[ids.ver];
    $(ids.preview).style.backgroundImage = ver ? `url("/api/overlay-bg/${slot}?v=${ver}")` : 'none';
    $(ids.remove).disabled = !ver;
  }
}

// Setelah gambar berubah, contoh chat, link OBS, dan pratinjau ikut diperbarui.
function changedOverlayBg() {
  refreshChatStyle();
  renderOverlayBg();
}

function bindOverlayBg() {
  $('chatBg').addEventListener('change', () => {
    settings.chatBg = $('chatBg').checked;
    changedOverlayBg();
  });

  for (const [slot, ids] of Object.entries(OVERLAY_BG)) {
    $(ids.file).addEventListener('change', async (event) => {
      const picked = event.target.files?.[0];
      event.target.value = '';
      if (!picked) return;
      if (picked.size > OVERLAY_BG_MAX_BYTES) return toast('Background terlalu besar, maksimal 3 MB');
      try {
        await soundRequest(`/api/overlay-bg/${slot}`, {
          method: 'POST',
          headers: { 'Content-Type': picked.type || 'application/octet-stream' },
          body: picked,
        });
        // A new version makes the overlay load the new picture. The upload also turns it on, so it shows at once.
        settings[ids.ver] = Date.now();
        if (slot === 'chat') settings.chatBg = true;
        if (slot === 'running') selectedRunningText().bg = true;
        changedOverlayBg();
        toast('Background diunggah');
      } catch (err) {
        toast(err.message);
      }
    });

    $(ids.remove).addEventListener('click', async () => {
      try {
        await soundRequest(`/api/overlay-bg/${slot}`, { method: 'DELETE' });
        settings[ids.ver] = 0;
        changedOverlayBg();
        toast('Background dihapus');
      } catch (err) {
        toast(err.message);
      }
    });
  }
  renderOverlayBg();
}

// ---- Ukuran dan rata teks overlay lagu (Spotify dan YT Music) ----

// The same choice is on both studio pages, so every control is found by class and kept in sync.
function renderNpOptions() {
  for (const [selector, key] of [['.js-np-fit', 'npFit'], ['.js-np-align', 'npAlign']]) {
    for (const button of document.querySelectorAll(selector)) {
      const on = button.dataset.value === settings[key];
      button.setAttribute('aria-checked', String(on));
      button.setAttribute('aria-selected', String(on));
    }
  }
  for (const input of document.querySelectorAll('.js-np-width')) input.value = settings.npWidth;
  for (const output of document.querySelectorAll('.js-np-width-out')) output.textContent = `${settings.npWidth} px`;
}

function setNpOption(key, value) {
  settings[key] = value;
  saveSettings();
  renderNpOptions();
  renderLinks();
  refreshPreview();
}

function bindNpOptions() {
  for (const button of document.querySelectorAll('.js-np-fit')) {
    button.addEventListener('click', () => setNpOption('npFit', button.dataset.value));
  }
  for (const button of document.querySelectorAll('.js-np-align')) {
    button.addEventListener('click', () => setNpOption('npAlign', button.dataset.value));
  }
  for (const input of document.querySelectorAll('.js-np-width')) {
    input.addEventListener('input', () => {
      settings.npWidth = Number(input.value);
      saveSettings();
      renderNpOptions();
      renderLinks();
      refreshPreviewSoon();
    });
  }
  renderNpOptions();
}

// ---- Lirik Spotify dan YT Music: jenis huruf dan warna. Perspektif memakai bindPerspective seperti overlay lain. ----


// Kartu template lirik. Contohnya tiga baris kecil yang meniru gaya tiap template.
const LYRICS_SAMPLE = ['Lampu kota menyala', 'Kita bernyanyi', 'Sampai pagi'];

function renderLyricsTemplates() {
  const grid = $('lyricsGrid');
  grid.replaceChildren();
  for (const template of LYRICS_TEMPLATES) {
    const on = settings.lyricsTemplate === template.id;
    const card = document.createElement('button');
    card.className = `ui-option${on ? ' is-on' : ''}`;
    card.type = 'button';
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(on));

    const thumb = document.createElement('div');
    thumb.className = `ly-thumb ly-${template.id}`;
    thumb.setAttribute('aria-hidden', 'true');
    LYRICS_SAMPLE.forEach((text, i) => {
      const row = document.createElement('div');
      row.className = i === 1 ? 'ly-row on' : 'ly-row';
      const span = document.createElement('span');
      span.textContent = text;
      row.append(span);
      thumb.append(row);
    });

    const name = document.createElement('div');
    name.className = 'mt-2 text-[12px] font-bold';
    name.textContent = template.label;
    const desc = document.createElement('div');
    desc.className = 'text-[10px] opacity-60';
    desc.textContent = template.desc;

    card.append(thumb, name, desc);
    card.addEventListener('click', () => {
      settings.lyricsTemplate = template.id;
      saveSettings();
      renderLyricsTemplates();
      renderLinks();
      refreshPreviewSoon();
      toast(`Template lirik ${template.label} dipakai`);
    });
    grid.append(card);
  }
  // Pilihan latar hanya untuk Kode Kinetik.
  $('lyricsCodeBgField').hidden = settings.lyricsTemplate !== 'kodek';
}

// Efek teks lirik: bayangan, glow, stroke, dan warna stroke. Setiap perubahan langsung terlihat di pratinjau.
function bindLyricsEffects() {
  const toggles = [['lyricsCodeBg', 'lyricsCodeBg'], ['lyricsShadow', 'lyricsShadow'], ['lyricsGlow', 'lyricsGlow'], ['lyricsStroke', 'lyricsStroke']];
  for (const [id, key] of toggles) {
    $(id).checked = settings[key];
    $(id).addEventListener('change', () => {
      settings[key] = $(id).checked;
      saveSettings();
      renderLinks();
      refreshPreviewSoon();
    });
  }
  const strokeColor = $('lyricsStrokeColor');
  strokeColor.value = settings.lyricsStrokeColor;
  strokeColor.addEventListener('input', () => {
    settings.lyricsStrokeColor = strokeColor.value;
    saveSettings();
    renderLinks();
    refreshPreviewSoon();
  });
}

function bindLyricsStyle() {
  const font = $('lyricsFont');
  for (const f of RUNNING_TEXT_FONTS) font.append(new Option(f.label, f.id));
  font.value = settings.lyricsFont;
  font.addEventListener('change', () => {
    settings.lyricsFont = font.value;
    saveSettings();
    renderLinks();
    refreshPreviewSoon();
  });

  const color = $('lyricsColor');
  color.value = settings.lyricsColor;
  color.addEventListener('input', () => {
    settings.lyricsColor = color.value;
    saveSettings();
    renderLinks();
    refreshPreviewSoon();
  });
}

// ---- Pembaca komentar dan alert. Suaranya dibuat di overlay (OBS), jadi pilihan suara dibaca dari browser panel ----

function bindTts() {
  for (const [id, key] of [['ttsChat', 'ttsChat'], ['ttsAlert', 'ttsAlert'], ['ttsJoin', 'ttsJoin'], ['ttsPrefix', 'ttsPrefix']]) {
    const input = $(id);
    input.checked = settings[key];
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      saveSettings();
      renderLinks();
    });
  }

  const rate = $('ttsRate');
  rate.value = settings.ttsRate;
  $('ttsRateOut').textContent = `${settings.ttsRate}×`;
  rate.addEventListener('input', () => {
    settings.ttsRate = Number(rate.value);
    $('ttsRateOut').textContent = `${settings.ttsRate}×`;
    saveSettings();
    renderLinks();
  });

  // Daftar suara ada di browser ini, dan kadang baru terisi setelah event voiceschanged.
  const voice = $('ttsVoice');
  const fillVoices = () => {
    voice.replaceChildren(new Option('Otomatis (Bahasa Indonesia)', ''));
    const voices = speechSynthesis.getVoices().slice().sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
    for (const v of voices) voice.append(new Option(`${v.name} (${v.lang})`, v.name));
    voice.value = voices.some((v) => v.name === settings.ttsVoice) ? settings.ttsVoice : '';
  };
  fillVoices();
  speechSynthesis.addEventListener('voiceschanged', fillVoices);
  voice.addEventListener('change', () => {
    settings.ttsVoice = voice.value;
    saveSettings();
    renderLinks();
  });

  // Coba suara di browser ini. Bunyinya hanya terdengar di komputer ini, bukan di siaran.
  $('ttsTest').addEventListener('click', () => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance('Halo, ini contoh suara pembaca komentar.');
    const picked = speechSynthesis.getVoices().find((v) => v.name === settings.ttsVoice);
    utterance.lang = picked?.lang || 'id-ID';
    if (picked) utterance.voice = picked;
    utterance.rate = settings.ttsRate;
    speechSynthesis.speak(utterance);
  });
}

// ---- Pilih lirik lagu: cari di LRCLIB dan simpan pilihan untuk lagu itu ----

// The last song each source reported. The hub sends these to the panel as nowplaying messages.
const latestTrack = { spotify: null, youtube: null };

// The music page the lyrics menu is on now: 'spotify' or 'youtube'.
let lyricsSource = 'spotify';

// Both music pages show the same lyrics menu. It moves to the page being opened, and its link, preview,
// and song picker then work on that page's source. The style settings are shared by both.
function placeLyricsMenu(view) {
  const source = { musik: 'spotify', ytmusic: 'youtube' }[view];
  if (!source || source === lyricsSource) return;
  lyricsSource = source;
  const key = source === 'youtube' ? 'lyricsyt' : 'lyrics';
  document.querySelector(`[data-lyrics-slot="${source}"]`).append($('lyricsMenu'));
  $('lyricsTitle').textContent = OVERLAYS[key].label;
  $('lyricsSourceName').textContent = source === 'youtube' ? 'YT Music' : 'Spotify';
  $('lyricsLink').dataset.link = key;
  $('lyricsFrame').dataset.frame = key;
  // The search belongs to the other source's song, so it starts over.
  delete $('lyricsQuery').dataset.key;
  $('lyricsQuery').value = '';
  $('lyricsResults').replaceChildren();
  renderLyricsNow();
  renderLinks();
}

// The song the picker works on: the last one reported by the source of the open page.
function lyricsTrack() {
  return latestTrack[lyricsSource];
}

function renderLyricsNow() {
  const track = lyricsTrack();
  $('lyricsNow').textContent = track?.key ? `Sedang diputar: ${track.title}, ${track.artist}` : 'Belum ada lagu yang diputar';
  // The search box follows the song. A new song fills it again and clears the old results.
  const input = $('lyricsQuery');
  if (track?.key && input.dataset.key !== track.key) {
    input.dataset.key = track.key;
    input.value = `${track.title} ${track.artist}`.trim();
    $('lyricsResults').replaceChildren();
  }
}

function renderLyricsResults(results) {
  const list = $('lyricsResults');
  list.replaceChildren();
  if (results.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Tidak ada lirik tersinkron yang cocok.';
    list.append(empty);
    return;
  }
  for (const r of results) {
    const li = document.createElement('li');
    const info = document.createElement('span');
    const length = `${Math.floor(r.duration / 60)}:${String(r.duration % 60).padStart(2, '0')}`;
    info.textContent = `${r.title}, ${r.artist}${r.album ? ` · ${r.album}` : ''} · ${length}`;
    const pick = document.createElement('button');
    pick.className = 'btn small';
    pick.type = 'button';
    pick.textContent = 'Pakai';
    pick.addEventListener('click', () => chooseLyrics(r.id));
    li.append(info, pick);
    list.append(li);
  }
}

async function searchLyricsFor() {
  const query = $('lyricsQuery').value.trim();
  if (!query) return toast('Isi judul atau artis dulu');
  try {
    const { results } = await api(`/api/lyrics/search?q=${encodeURIComponent(query)}`);
    renderLyricsResults(results);
  } catch (err) {
    toast(err.message);
  }
}

// id null removes the pick, so the song goes back to automatic lyrics.
async function chooseLyrics(id) {
  const track = lyricsTrack();
  if (!track?.key) return toast('Putar lagu dulu, lalu pilih liriknya');
  try {
    await api('/api/lyrics/override', { key: track.key, id });
    toast(id === null ? 'Kembali ke lirik otomatis' : 'Lirik dipilih untuk lagu ini');
  } catch (err) {
    toast(err.message);
  }
}

function bindLyricsPicker() {
  $('lyricsSearch').addEventListener('click', searchLyricsFor);
  $('lyricsQuery').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') searchLyricsFor();
  });
  $('lyricsAuto').addEventListener('click', () => chooseLyrics(null));
  renderLyricsNow();
}

// ---- Streamer: semua akun yang sudah daftar, dan link langsung ke yang sedang live ----

const STREAMERS_POLL_MS = 20000;

function tiktokUrl(name, live) {
  const handle = encodeURIComponent(name);
  return live ? `https://www.tiktok.com/@${handle}/live` : `https://www.tiktok.com/@${handle}`;
}

function streamerAvatar(person) {
  const el = document.createElement('div');
  el.className = 'streamer-avatar';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = (person.tiktok || person.name).charAt(0);
  return el;
}

function streamerNames(person) {
  const box = document.createElement('div');
  box.className = 'flex-1 min-w-0';
  const title = document.createElement('div');
  title.className = 'text-[13px] font-bold truncate';
  title.textContent = person.tiktok ? `@${person.tiktok}` : person.name;
  if (person.me) title.textContent += ' (kamu)';
  const sub = document.createElement('div');
  sub.className = 'text-[11px] opacity-60 truncate';
  sub.textContent = person.tiktok ? `Akun Streamover: ${person.name}` : 'Belum mengisi username TikTok';
  box.append(title, sub);
  return box;
}

function liveCard(person) {
  const card = document.createElement('div');
  card.className = 'streamer-card';
  const watch = document.createElement('a');
  watch.className = 'watch-btn';
  watch.href = tiktokUrl(person.tiktok, true);
  watch.target = '_blank';
  watch.rel = 'noopener noreferrer';
  watch.textContent = 'Tonton live';
  watch.setAttribute('aria-label', `Tonton live @${person.tiktok} di TikTok`);
  card.append(streamerAvatar(person), streamerNames(person), watch);
  return card;
}

function streamerRow(person) {
  const row = document.createElement('li');
  row.className = 'flex items-center gap-3 py-3';
  const side = document.createElement('div');
  side.className = 'flex items-center gap-3 shrink-0';
  const pill = document.createElement('span');
  pill.className = person.live ? 'live-pill' : 'offline-pill';
  pill.textContent = person.live ? 'LIVE' : 'Offline';
  side.append(pill);
  if (person.tiktok) {
    const link = document.createElement('a');
    link.className = person.live ? 'watch-btn' : 'profile-link';
    link.href = tiktokUrl(person.tiktok, person.live);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = person.live ? 'Tonton live' : 'Profil TikTok';
    side.append(link);
  }
  row.append(streamerAvatar(person), streamerNames(person), side);
  return row;
}

function renderStreamers(list) {
  const live = list.filter((person) => person.live && person.tiktok);
  $('streamersLive').replaceChildren(...live.map(liveCard));
  $('streamersLiveEmpty').hidden = live.length > 0;
  $('streamersAll').replaceChildren(...list.map(streamerRow));
  $('streamersSummary').textContent = `${list.length} terdaftar • ${live.length} sedang live`;
  const badge = $('streamersLiveBadge');
  badge.hidden = live.length === 0;
  badge.textContent = live.length ? `${live.length} live` : '';
}

async function loadStreamers() {
  try {
    const { streamers } = await api('/api/streamers');
    renderStreamers(streamers);
  } catch (err) {
    if (currentView() === 'streamers') toast(err.message);
  }
}

function bindStreamers() {
  $('streamersRefresh').addEventListener('click', loadStreamers);
  // The sidebar badge stays current on every page, but a tab in the background doesn't ask.
  setInterval(() => {
    if (!document.hidden) loadStreamers();
  }, STREAMERS_POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loadStreamers();
  });
  loadStreamers();
}

// ---- Soundboard: 10 slot. Tiap slot berisi suara yang diunggah sendiri dan dimainkan di overlay OBS ----

const SOUND_MAX_MB = 5;
let soundSlots = [];

// Sends a request to the server and throws the server's message when it fails.
async function soundRequest(path, options = {}) {
  const res = await fetch(path, { credentials: 'same-origin', ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function loadSoundboard() {
  const { slots } = await soundRequest('/api/soundboard');
  soundSlots = slots;
  $('soundGrid').replaceChildren(...slots.map((slot) => soundCard(slot)));
}

function soundCard(slot) {
  const n = slot.slot + 1;
  const card = document.createElement('div');
  card.className = 'ui-option space-y-2';

  const head = document.createElement('div');
  head.className = 'text-[10px] font-bold tracking-normal opacity-60';
  head.textContent = `SLOT ${n}`;

  const name = document.createElement('input');
  name.className = 'ui-input';
  name.value = slot.name;
  name.placeholder = `Suara ${n}`;
  name.maxLength = 40;
  name.setAttribute('aria-label', `Nama slot ${n}`);
  name.dataset.action = 'name';
  name.dataset.slot = slot.slot;

  const buttons = document.createElement('div');
  buttons.className = 'flex gap-2 flex-wrap';

  const play = document.createElement('button');
  play.className = 'ui-btn ui-btn-primary ui-btn-sm';
  play.type = 'button';
  play.textContent = 'Mainkan';
  play.disabled = !slot.hasFile;
  play.dataset.action = 'play';
  play.dataset.slot = slot.slot;

  // The label wraps a hidden file input, so the whole label opens the file picker.
  const upload = document.createElement('label');
  upload.className = 'ui-btn ui-btn-sm';
  upload.textContent = slot.hasFile ? 'Ganti' : 'Unggah';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg';
  file.style.display = 'none';
  file.dataset.action = 'upload';
  file.dataset.slot = slot.slot;
  upload.append(file);

  const remove = document.createElement('button');
  remove.className = 'ui-btn ui-btn-sm';
  remove.type = 'button';
  remove.textContent = 'Hapus';
  remove.disabled = !slot.hasFile;
  remove.dataset.action = 'remove';
  remove.dataset.slot = slot.slot;

  buttons.append(play, upload, remove);
  const status = document.createElement('div');
  status.className = 'text-[11px] opacity-60';
  status.textContent = slot.hasFile ? 'Ada suara' : 'Kosong';
  card.append(head, name, buttons, status);
  return card;
}

function soundVolume() {
  return Number($('soundVolume').value) / 100;
}

// ---- Papan skor: top gifter dan top tap. Satu halaman, dua overlay ----

function renderBoardChips() {
  const groups = [
    ['.js-boardtheme', BOARD_THEMES, 'theme'],
    ['.js-boardpos', BOARD_POSITIONS, 'pos'],
  ];
  for (const [selector, options, key] of groups) {
    for (const wrap of document.querySelectorAll(selector)) {
      wrap.replaceChildren();
      for (const option of options) {
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.type = 'button';
        chip.setAttribute('role', 'radio');
        chip.setAttribute('aria-checked', String(settings.board[key] === option.id));
        chip.textContent = option.label;
        chip.addEventListener('click', () => {
          settings.board[key] = option.id;
          renderBoardControls();
          changedBoard();
        });
        wrap.append(chip);
      }
    }
  }
}

// Writes the values of the board controls back to the settings (they may have been set from the saved settings).
function renderBoardControls() {
  renderBoardChips();
  const b = settings.board;
  $('boardN').value = b.n;
  $('boardNOut').textContent = b.n;
  $('boardSize').value = b.size;
  $('boardSizeOut').textContent = `${b.size}px`;
  $('boardColor').value = b.color;
  $('boardAccent').value = b.accent;
  $('boardBg').value = b.bg;
  $('boardBga').value = b.bga;
  $('boardBgaOut').textContent = `${b.bga}%`;
  $('boardFont').value = b.font;
  $('boardTitleFont').value = b.titleFont;
  $('boardTitleColor').value = b.titleColor || b.accent;
  $('boardTitleColorAuto').disabled = !b.titleColor;
  $('boardTitleGift').value = b.titleGift;
  $('boardTitleTap').value = b.titleTap;
}

function changedBoard() {
  saveSettings();
  renderLinks();
  refreshPreviewSoon();
}

// ---- Gamer Studio: 5 template overlay gamer ----

// Kartu template: gambar mini dengan warna template, dipilih seperti radio.
function renderGamerTemplates() {
  const grid = $('gamerGrid');
  grid.replaceChildren();
  for (const t of GAMER_TEMPLATES) {
    const [acc, acc2, base] = t.colors;
    const selected = settings.gamer.tpl === t.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'gamer-card';
    card.dataset.tpl = t.id;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(selected));
    card.style.setProperty('--acc', acc);
    card.style.setProperty('--acc2', acc2);
    card.style.setProperty('--base', base);

    const art = document.createElement('div');
    art.className = 'gamer-art';
    art.innerHTML = '<span class="ga-bar"></span><span class="ga-cam"></span><span class="ga-feed"></span><span class="ga-feed s2"></span><span class="ga-head"></span><span class="ga-xp"><i></i></span>';
    art.querySelector('.ga-head').textContent = t.words.gift;

    const name = document.createElement('div');
    name.className = 'gamer-card-name';
    name.textContent = t.label;
    const hint = document.createElement('div');
    hint.className = 'gamer-card-hint';
    hint.textContent = t.hint;

    card.append(art, name, hint);
    card.addEventListener('click', () => {
      settings.gamer.tpl = t.id;
      renderGamerControls();
      changedGamer();
    });
    grid.append(card);
  }
}

// Bagian yang sedang diedit di kartu Kustom per bagian. Tidak disimpan.
let gamerEditPart = 'stats';

function renderGamerControls() {
  const g = settings.gamer;
  renderGamerTemplates();
  const chips = (selector, items, current, pick) => {
    const wrap = document.querySelector(selector);
    wrap.replaceChildren();
    for (const it of items) {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.type = 'button';
      chip.setAttribute('role', 'radio');
      chip.setAttribute('aria-checked', String(current === it.id));
      chip.textContent = it.label;
      chip.addEventListener('click', () => pick(it.id));
      wrap.append(chip);
    }
  };
  chips('.js-gamerformat', GAMER_FORMATS, g.format, (id) => {
    settings.gamer.format = id;
    renderGamerControls();
    changedGamer();
  });
  const fmt = gamerFormat(g.format);
  $('gamerFormatHint').textContent = g.mode === 'split'
    ? `Format ${fmt.label} dipakai untuk tata letak di pratinjau. Di mode terpisah, setiap link seukuran bagiannya sendiri.`
    : `Kanvas ${fmt.w} × ${fmt.h}. Buat Browser Source di OBS dengan ukuran ini.`;
  // Pratinjau mengikuti format: portrait ditampilkan tegak.
  const stage = document.querySelector('[data-frame="gamer"]').closest('.stage');
  stage.classList.toggle('is-portrait', g.format === 'portrait');
  stage.classList.toggle('is-classic', g.format === 'classic');
  stage.dataset.canvasW = fmt.w;
  fitStages();

  chips('.js-gamercam', GAMER_CAM_POSITIONS, g.cam, (id) => {
    settings.gamer.cam = id;
    // Memilih sudut membuang posisi drag kamera, supaya kamera pindah ke sudut itu.
    delete settings.gamer.pos[settings.gamer.format].cam;
    renderGamerControls();
    changedGamer();
  });
  chips('.js-gamermode', GAMER_MODES, g.mode, (id) => {
    settings.gamer.mode = id;
    renderGamerControls();
    changedGamer();
  });
  const split = g.mode === 'split';
  $('gamerModeHint').textContent = split
    ? 'Setiap bagian punya link OBS sendiri yang ukurannya pas dengan bagian itu saja (bukan ukuran layout), jadi bisa dipasang, digeser, dan diubah ukurannya satu per satu di OBS.'
    : 'Semua bagian ada di satu link OBS seukuran layout. Bagian yang tidak dicentang tidak tampil.';
  $('gamerPartsTitle').textContent = split ? 'Tambah bagian (satu link per bagian)' : 'Bagian overlay';
  // Drag posisi hanya berarti untuk satu overlay. Di mode terpisah posisi diatur di OBS.
  const frame = document.querySelector('[data-frame="gamer"]');
  if (split) delete frame.dataset.edit;
  else frame.dataset.edit = '1';
  stage.classList.toggle('is-editable', !split);
  $('gamerPosRow').hidden = split;
  $('gamerPosGrid').hidden = split;
  renderGamerPosGrid();
  const partsWrap = $('gamerParts');
  partsWrap.replaceChildren();
  for (const part of GAMER_PARTS) {
    if (split) {
      const row = document.createElement('div');
      row.className = 'gamer-part-row';
      const name = document.createElement('span');
      name.textContent = part.label;
      const added = g.parts[part.id];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = added ? 'btn small' : 'btn small primary';
      button.textContent = added ? 'Hapus' : 'Tambah';
      button.setAttribute('aria-label', `${added ? 'Hapus' : 'Tambah'} ${part.label}`);
      button.addEventListener('click', () => {
        settings.gamer.parts[part.id] = !added;
        if (part.id === 'cam' && !added && settings.gamer.cam === 'off') settings.gamer.cam = 'bl';
        renderGamerControls();
        changedGamer();
        toast(added ? `${part.label} dihapus` : `${part.label} ditambahkan, salin link-nya di kartu Pakai di OBS`);
      });
      row.append(name, button);
      partsWrap.append(row);
    } else {
      const label = document.createElement('label');
      label.className = 'check';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = g.parts[part.id];
      box.addEventListener('change', () => {
        settings.gamer.parts[part.id] = box.checked;
        changedGamer();
      });
      label.append(box, ` ${part.label}`);
      partsWrap.append(label);
    }
  }
  $('gamerPosReset').disabled = !Object.keys(g.pos[g.format]).length;
  $('gamerCamW').value = g.camw;
  $('gamerCamWOut').textContent = `${g.camw}px`;
  $('gamerCamW').disabled = g.cam === 'off';
  $('gamerGoal').value = g.goal;
  $('gamerDuration').value = g.duration;
  $('gamerDurationOut').textContent = `${g.duration} detik`;
  $('gamerFeedChat').checked = g.feedChat;
  const tpl = GAMER_TEMPLATES.find((t) => t.id === g.tpl);
  $('gamerAccent').value = g.accent || tpl.colors[0];
  $('gamerAccentAuto').disabled = !g.accent;
  $('gamerActiveName').textContent = tpl.label;
  renderGamerStyleEditor();
  renderGamerFx();
  renderGamerTriggers();
}

// Warna bawaan template untuk isian warna yang belum dikustom.
function gamerTemplateColor(key) {
  const tpl = GAMER_TEMPLATES.find((t) => t.id === settings.gamer.tpl);
  if (key === 'acc') return settings.gamer.accent || tpl.colors[0];
  if (key === 'acc2') return tpl.colors[1];
  if (key === 'bg') return tpl.colors[2];
  return tpl.id === 'rpg' ? '#f6ead0' : '#ffffff';
}

// Kartu Kustom per bagian: warna, font, teks, dan gambar untuk satu bagian.
// Dibuat ulang hanya saat bagian atau template berganti, supaya fokus di kolom teks tidak hilang saat mengetik.
function renderGamerStyleEditor() {
  const g = settings.gamer;
  const partId = gamerEditPart;
  const st = g.style[partId];
  const part = GAMER_PARTS.find((p) => p.id === partId);
  const tpl = GAMER_TEMPLATES.find((t) => t.id === g.tpl);

  const tabs = $('gamerStyleTabs');
  tabs.replaceChildren();
  for (const p of GAMER_PARTS) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.setAttribute('role', 'tab');
    chip.setAttribute('aria-selected', String(p.id === partId));
    chip.setAttribute('aria-checked', String(p.id === partId));
    const custom = gamerPartCustomized(p.id);
    chip.textContent = custom ? `${p.label} •` : p.label;
    chip.addEventListener('click', () => {
      gamerEditPart = p.id;
      renderGamerStyleEditor();
    });
    tabs.append(chip);
  }

  const body = $('gamerStyleBody');
  body.replaceChildren();
  const changed = () => {
    changedGamer();
    $('gamerStyleReset').disabled = !gamerPartCustomized(partId);
    const tab = tabs.querySelector('[aria-selected="true"]');
    if (tab) tab.textContent = gamerPartCustomized(partId) ? `${part.label} •` : part.label;
  };

  // Warna
  const colorsTitle = document.createElement('div');
  colorsTitle.className = 'field-label';
  colorsTitle.textContent = 'Warna';
  const colors = document.createElement('div');
  colors.className = 'gamer-colors';
  const COLOR_FIELDS = [
    { key: 'acc', label: 'Aksen' },
    { key: 'acc2', label: 'Aksen 2' },
    { key: 'text', label: 'Teks' },
    { key: 'bg', label: 'Latar panel' },
  ];
  for (const f of COLOR_FIELDS) {
    const cell = document.createElement('div');
    cell.className = 'gamer-color';
    const label = document.createElement('label');
    label.className = 'color';
    const input = document.createElement('input');
    input.type = 'color';
    input.value = st[f.key] || gamerTemplateColor(f.key);
    label.append(`${f.label} `, input);
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'btn ghost small';
    reset.textContent = 'Template';
    reset.title = `Pakai warna ${f.label.toLowerCase()} dari template`;
    reset.disabled = !st[f.key];
    input.addEventListener('input', () => {
      st[f.key] = input.value;
      reset.disabled = false;
      if (f.key === 'bg') alphaWrap.hidden = false;
      changed();
    });
    reset.addEventListener('click', () => {
      st[f.key] = '';
      input.value = gamerTemplateColor(f.key);
      reset.disabled = true;
      if (f.key === 'bg') alphaWrap.hidden = true;
      changed();
    });
    cell.append(label, reset);
    colors.append(cell);
  }
  const alphaWrap = document.createElement('div');
  alphaWrap.className = 'field';
  alphaWrap.hidden = !st.bg;
  const alphaHead = document.createElement('div');
  alphaHead.className = 'field-head';
  const alphaLabel = document.createElement('label');
  alphaLabel.htmlFor = 'gamerStyleAlpha';
  alphaLabel.textContent = 'Kepekatan latar';
  const alphaOut = document.createElement('output');
  alphaOut.textContent = `${st.bga}%`;
  alphaHead.append(alphaLabel, alphaOut);
  const alpha = document.createElement('input');
  alpha.type = 'range';
  alpha.id = 'gamerStyleAlpha';
  alpha.min = '0';
  alpha.max = '100';
  alpha.step = '5';
  alpha.value = st.bga;
  alpha.addEventListener('input', () => {
    st.bga = Number(alpha.value);
    alphaOut.textContent = `${st.bga}%`;
    changed();
  });
  alphaWrap.append(alphaHead, alpha);

  // Font dan hiasan
  const fontField = document.createElement('div');
  fontField.className = 'field';
  const fontLabel = document.createElement('label');
  fontLabel.className = 'field-label';
  fontLabel.htmlFor = 'gamerStyleFont';
  fontLabel.textContent = 'Font';
  const font = document.createElement('select');
  font.id = 'gamerStyleFont';
  font.className = 'ui-input';
  for (const f of GAMER_FONTS) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = f.id ? f.label : `${f.label} (${tpl.label})`;
    opt.selected = st.font === f.id;
    font.append(opt);
  }
  font.addEventListener('change', () => {
    st.font = font.value;
    changed();
  });
  fontField.append(fontLabel, font);

  const plainLabel = document.createElement('label');
  plainLabel.className = 'check';
  const plain = document.createElement('input');
  plain.type = 'checkbox';
  plain.checked = st.plain;
  plain.addEventListener('change', () => {
    st.plain = plain.checked;
    changed();
  });
  plainLabel.append(plain, ' Polos: tanpa garis, sudut, dan bayangan dari template');

  // Gambar
  const imgField = document.createElement('div');
  imgField.className = 'field';
  const imgTitle = document.createElement('div');
  imgTitle.className = 'field-label';
  imgTitle.textContent = 'Gambar';
  const imgRow = document.createElement('div');
  imgRow.className = 'flex items-center gap-2 flex-wrap';
  const thumb = document.createElement('div');
  thumb.className = 'gamer-img-thumb';
  if (st.img) {
    thumb.classList.add('has-img');
    thumb.style.setProperty('--thumb', `url("/api/overlay-bg/gamer-${partId}?v=${st.img}")`);
  }
  const upload = document.createElement('label');
  upload.className = 'btn small';
  upload.textContent = st.img ? 'Ganti' : 'Unggah';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/png,image/jpeg,image/webp,image/gif';
  file.hidden = true;
  upload.append(file);
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'btn ghost small';
  remove.textContent = 'Hapus';
  remove.disabled = !st.img;
  file.addEventListener('change', async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    if (picked.size > OVERLAY_BG_MAX_BYTES) return toast('Gambar terlalu besar, maksimal 3 MB');
    try {
      await soundRequest(`/api/overlay-bg/gamer-${partId}`, {
        method: 'POST',
        headers: { 'Content-Type': picked.type || 'application/octet-stream' },
        body: picked,
      });
      // Versi baru membuat overlay memuat gambar baru.
      st.img = Date.now();
      changedGamer();
      renderGamerStyleEditor();
      toast('Gambar diunggah');
    } catch (err) {
      toast(err.message);
    }
  });
  remove.addEventListener('click', async () => {
    try {
      await soundRequest(`/api/overlay-bg/gamer-${partId}`, { method: 'DELETE' });
      st.img = 0;
      changedGamer();
      renderGamerStyleEditor();
      toast('Gambar dihapus');
    } catch (err) {
      toast(err.message);
    }
  });
  imgRow.append(thumb, upload, remove);
  const imgHint = document.createElement('p');
  imgHint.className = 'hint';
  imgHint.textContent = `${GAMER_IMAGE_ROLES[partId]}. PNG, JPG, WebP, atau GIF, maksimal 3 MB.`;
  imgField.append(imgTitle, imgRow, imgHint);

  // Teks
  const textsTitle = document.createElement('div');
  textsTitle.className = 'field-label';
  textsTitle.textContent = 'Teks';
  const texts = document.createElement('div');
  texts.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
  for (const f of GAMER_TEXT_FIELDS[partId]) texts.append(gamerTextField(f, tpl));

  if (partId === 'alerts') {
    // Teks alert diatur per event di kartu Animasi alert, bersama gerak dan efeknya.
    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = 'Teks alert (label atas, judul, nama, teks bawah) diatur per event di kartu Animasi alert di bawah.';
    body.append(colorsTitle, colors, alphaWrap, fontField, plainLabel, imgField, textsTitle, note);
  } else {
    body.append(colorsTitle, colors, alphaWrap, fontField, plainLabel, imgField, textsTitle, texts);
  }
  $('gamerStyleReset').disabled = !gamerPartCustomized(partId);
}

// ---- Posisi dan ukuran yang presisi: kolom X, Y, dan ukuran untuk tiap bagian ----
// gamerRects: posisi sebenarnya di pratinjau (dilaporkan overlay), dipakai untuk bagian yang belum digeser.
let gamerRects = {};
let gamerSelectedPart = '';

function gamerFrame() {
  return document.querySelector('[data-frame="gamer"]');
}

function sendToGamerPreview(message) {
  gamerFrame()?.contentWindow?.postMessage(message, location.origin);
}

function renderGamerPosGrid() {
  const grid = $('gamerPosGrid');
  if (!grid) return;
  const g = settings.gamer;
  const fmt = gamerFormat(g.format);
  grid.replaceChildren();
  const head = document.createElement('div');
  head.className = 'pos-row pos-head';
  head.innerHTML = '<span>Bagian</span><span>X</span><span>Y</span><span>Ukuran</span><span></span>';
  grid.append(head);
  for (const part of GAMER_PARTS) {
    if (!g.parts[part.id] || (part.id === 'cam' && g.cam === 'off')) continue;
    const saved = g.pos[fmt.id][part.id];
    const now = saved || gamerRects[part.id];
    const row = document.createElement('div');
    row.className = 'pos-row';
    row.dataset.part = part.id;
    row.classList.toggle('is-selected', gamerSelectedPart === part.id);
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'pos-name';
    name.textContent = part.label;
    name.title = 'Pilih bagian ini di pratinjau';
    name.addEventListener('click', () => {
      gamerSelectedPart = part.id;
      sendToGamerPreview({ type: 'gamer-select', part: part.id });
      for (const r of grid.querySelectorAll('.pos-row')) r.classList.toggle('is-selected', r.dataset.part === part.id);
    });
    const field = (key, value, opts) => {
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'ui-input pos-input';
      input.dataset.key = key;
      input.step = opts.step;
      input.min = opts.min;
      input.max = opts.max;
      input.value = value ?? '';
      input.placeholder = 'auto';
      input.setAttribute('aria-label', `${opts.label} ${part.label}`);
      input.addEventListener('input', () => applyPosInput(part.id, row));
      return input;
    };
    const x = field('x', now?.x, { step: 1, min: 0, max: fmt.w, label: 'Posisi X' });
    const y = field('y', now?.y, { step: 1, min: 0, max: fmt.h, label: 'Posisi Y' });
    const size = field('s', now ? Math.round((now.s || 1) * 100) : '', { step: 1, min: 40, max: 250, label: 'Ukuran persen' });
    const sizeWrap = document.createElement('label');
    sizeWrap.className = 'pos-size';
    sizeWrap.append(size, '%');
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'btn ghost small';
    reset.textContent = 'Reset';
    reset.disabled = !saved;
    reset.addEventListener('click', () => {
      delete settings.gamer.pos[fmt.id][part.id];
      changedGamer();
      renderGamerControls();
    });
    row.append(name, x, y, sizeWrap, reset);
    grid.append(row);
  }
}

// Angka yang diketik langsung diterapkan ke pratinjau dan disimpan, tanpa memuat ulang pratinjau.
function applyPosInput(partId, row) {
  const fmt = gamerFormat(settings.gamer.format);
  const val = (key) => row.querySelector(`[data-key="${key}"]`).value;
  const fallback = gamerRects[partId] || { x: 0, y: 0, s: 1 };
  const x = val('x') === '' ? fallback.x : Number(val('x'));
  const y = val('y') === '' ? fallback.y : Number(val('y'));
  const pct = val('s') === '' ? (fallback.s || 1) * 100 : Number(val('s'));
  if (![x, y, pct].every(Number.isFinite)) return;
  const s = gamerScale(pct / 100);
  const pos = { x: clampTo(Math.round(x), { min: 0, max: fmt.w }), y: clampTo(Math.round(y), { min: 0, max: fmt.h }) };
  if (s !== 1) pos.s = s;
  settings.gamer.pos[fmt.id][partId] = pos;
  sendToGamerPreview({ type: 'gamer-set', part: partId, x: pos.x, y: pos.y, s });
  row.querySelector('button.btn').disabled = false;
  $('gamerPosReset').disabled = false;
  saveSettings();
  renderLinks();
}

// Isi ulang kolom satu bagian dari posisi terbaru, kecuali kolom yang sedang diketik.
function syncPosRow(partId, pos) {
  const row = $('gamerPosGrid')?.querySelector(`.pos-row[data-part="${partId}"]`);
  if (!row) return;
  const values = { x: pos.x, y: pos.y, s: Math.round((pos.s || 1) * 100) };
  for (const [key, v] of Object.entries(values)) {
    const input = row.querySelector(`[data-key="${key}"]`);
    if (input && document.activeElement !== input) input.value = v;
  }
  row.querySelector('button.btn').disabled = !settings.gamer.pos[gamerFormat(settings.gamer.format).id][partId];
}

// Satu teks overlay: kolom isian dan sakelar Tampil. Kosong berarti teks bawaan template (terlihat sebagai contoh).
// Tampil dimatikan berarti teks itu tidak muncul sama sekali di overlay.
function gamerTextField(f, tpl) {
  const g = settings.gamer;
  const field = document.createElement('div');
  field.className = 'field';
  const head = document.createElement('div');
  head.className = 'field-head';
  const label = document.createElement('label');
  label.htmlFor = `gamerText_${f.id}`;
  label.textContent = f.label;
  const shown = !g.hide.includes(f.id);
  const toggle = document.createElement('label');
  toggle.className = 'check text-toggle';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = shown;
  box.setAttribute('aria-label', `Tampilkan ${f.label}`);
  toggle.append(box, ' Tampil');
  head.append(label, toggle);
  const input = document.createElement('input');
  input.id = `gamerText_${f.id}`;
  input.className = 'ui-input';
  input.maxLength = f.max;
  input.value = g.texts[f.id] || '';
  input.placeholder = f.ph || (f.def === null ? tpl.words[f.word] : f.def) || 'Kosong';
  input.disabled = !shown;
  input.addEventListener('input', () => {
    const v = input.value.trim().slice(0, f.max);
    if (v) g.texts[f.id] = v;
    else delete g.texts[f.id];
    changedGamer();
  });
  box.addEventListener('change', () => {
    g.hide = box.checked ? g.hide.filter((id) => id !== f.id) : [...g.hide, f.id];
    input.disabled = !box.checked;
    field.classList.toggle('dimmed', !box.checked);
    changedGamer();
  });
  field.classList.toggle('dimmed', !shown);
  field.append(head, input);
  return field;
}

// Daftar variabel teks yang bisa ditulis, misalnya {user} dan {gift}.
function gamerVarsHint() {
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = `Variabel: ${GAMER_TEXT_VARS.map((v) => `{${v.id}} ${v.label}`).join(' · ')}. Contoh: "{user} kirim {count} {gift}!"`;
  return hint;
}

// Kolom pilihan (select) dengan label, dipakai editor animasi dan trigger.
function selectField(label, items, value, onChange) {
  const field = document.createElement('label');
  field.className = 'field';
  const title = document.createElement('span');
  title.className = 'field-label';
  title.textContent = label;
  const select = document.createElement('select');
  select.className = 'ui-input';
  for (const it of items) {
    const opt = document.createElement('option');
    opt.value = it.id;
    opt.textContent = it.label;
    opt.selected = it.id === value;
    select.append(opt);
  }
  select.addEventListener('change', () => onChange(select.value));
  field.append(title, select);
  return field;
}

function rangeField(label, { min, max, step = 1, value, format }, onInput) {
  const field = document.createElement('div');
  field.className = 'field';
  const head = document.createElement('div');
  head.className = 'field-head';
  const title = document.createElement('span');
  title.textContent = label;
  const out = document.createElement('output');
  out.textContent = format(value);
  head.append(title, out);
  const input = document.createElement('input');
  input.type = 'range';
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = value;
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => {
    out.textContent = format(Number(input.value));
    onInput(Number(input.value));
  });
  field.append(head, input);
  return field;
}

function checkField(label, checked, onChange) {
  const wrap = document.createElement('label');
  wrap.className = 'check';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = checked;
  box.addEventListener('change', () => onChange(box.checked));
  wrap.append(box, ` ${label}`);
  return wrap;
}

// ---- Animasi alert per event ----
// Disimpan di pengaturan akun. Overlay membacanya dari server, jadi link OBS tidak berubah.
let gamerFxKind = 'gift';

function changedGamerLive() {
  saveSettings();
}

function renderGamerFx() {
  const fx = settings.gamer.fx[gamerFxKind];
  const tabs = $('gamerFxTabs');
  tabs.replaceChildren();
  for (const kind of GAMER_ALERT_KINDS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(kind.id === gamerFxKind));
    const f = settings.gamer.fx[kind.id];
    const custom = f.in || f.out || !f.auto || f.emoji || f.dur || f.off;
    chip.textContent = `${kind.label}${custom ? ' •' : ''}`;
    chip.addEventListener('click', () => {
      gamerFxKind = kind.id;
      renderGamerFx();
    });
    tabs.append(chip);
  }

  const body = $('gamerFxBody');
  body.replaceChildren();
  const update = (rerender) => {
    changedGamerLive();
    if (rerender) renderGamerFx();
  };

  body.append(checkField('Matikan alert bawaan untuk event ini (trigger kustom tetap jalan)', fx.off, (v) => { fx.off = v; update(true); }));

  // Teks alert event ini: label atas, judul, nama, dan teks bawah.
  const suffix = gamerFxKind.charAt(0).toUpperCase() + gamerFxKind.slice(1);
  const tpl = GAMER_TEMPLATES.find((t) => t.id === settings.gamer.tpl);
  const textTitle = document.createElement('div');
  textTitle.className = 'field-label';
  textTitle.textContent = 'Teks alert (kosong: teks bawaan template, matikan Tampil untuk menghilangkannya)';
  const texts = document.createElement('div');
  texts.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
  for (const f of GAMER_TEXT_FIELDS.alerts.filter((x) => x.id.slice(1) === suffix)) texts.append(gamerTextField(f, tpl));
  body.append(textTitle, gamerVarsHint(), texts);

  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
  grid.append(
    selectField('Animasi masuk', GAMER_ANIM_IN, fx.in, (v) => { fx.in = v; update(true); }),
    selectField('Animasi keluar', GAMER_ANIM_OUT, fx.out, (v) => { fx.out = v; update(true); }),
  );
  body.append(grid);

  body.append(rangeField('Lama tampil', { min: 0, max: 15, value: fx.dur, format: (v) => (v ? `${v} detik` : 'Ikut pengaturan umum') }, (v) => { fx.dur = v; changedGamerLive(); }));

  const fxTitle = document.createElement('div');
  fxTitle.className = 'field-label';
  fxTitle.textContent = 'Efek';
  body.append(fxTitle);
  body.append(checkField('Otomatis ikut template (efek besar hanya untuk gift mahal dan naik level)', fx.auto, (v) => { fx.auto = v; update(true); }));
  if (!fx.auto) {
    const list = document.createElement('div');
    list.className = 'grid grid-cols-2 sm:grid-cols-3 gap-2';
    for (const e of GAMER_FX) list.append(checkField(e.label, fx.fx[e.id], (v) => { fx.fx[e.id] = v; update(true); }));
    body.append(list);
  }

  const emojiField = document.createElement('label');
  emojiField.className = 'field';
  const emojiLabel = document.createElement('span');
  emojiLabel.className = 'field-label';
  emojiLabel.textContent = 'Partikel emoji (pisahkan dengan spasi, kosong: bentuk template)';
  const emoji = document.createElement('input');
  emoji.className = 'ui-input';
  emoji.maxLength = 24;
  emoji.placeholder = '🔥 💎 ⭐';
  emoji.value = fx.emoji;
  emoji.addEventListener('input', () => {
    fx.emoji = emoji.value.trim();
    changedGamerLive();
  });
  emojiField.append(emojiLabel, emoji);
  body.append(emojiField);
}

// Tes alert untuk jenis event yang sedang diedit.
async function testGamerFx() {
  try {
    if (gamerFxKind === 'level') await soundRequest('/api/gamer-test/level', { method: 'POST' });
    else await soundRequest(`/api/test/${gamerFxKind}`, { method: 'POST' });
  } catch (err) {
    toast(err.message);
  }
}

// ---- Trigger kustom ----
const GAMER_MEDIA_MAX_BYTES = 15 * 1024 * 1024;

async function uploadGamerMedia(file) {
  if (file.size > GAMER_MEDIA_MAX_BYTES) throw new Error('File terlalu besar, maksimal 15 MB');
  const data = await soundRequest('/api/gamer-media', {
    method: 'POST',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  return data.file;
}

function deleteGamerMedia(file) {
  if (file) soundRequest(`/api/gamer-media/${file}`, { method: 'DELETE' }).catch(() => {});
}

// Tombol unggah + pratinjau kecil untuk media atau suara satu trigger.
function mediaPicker({ label, accept, file, kind, onPick, onRemove }) {
  const field = document.createElement('div');
  field.className = 'field';
  const title = document.createElement('div');
  title.className = 'field-label';
  title.textContent = label;
  const row = document.createElement('div');
  row.className = 'flex items-center gap-2 flex-wrap';
  if (file) {
    const url = `/api/gamer-media/${file}`;
    const type = mediaType(file);
    let preview;
    if (type === 'video') {
      preview = document.createElement('video');
      preview.src = url;
      preview.muted = true;
      preview.loop = true;
      preview.autoplay = true;
      preview.playsInline = true;
    } else if (type === 'audio') {
      preview = document.createElement('audio');
      preview.src = url;
      preview.controls = true;
    } else {
      preview = document.createElement('img');
      preview.src = url;
      preview.alt = '';
    }
    preview.className = type === 'audio' ? 'trig-audio' : 'trig-thumb';
    row.append(preview);
  }
  const upload = document.createElement('label');
  upload.className = 'btn small';
  upload.textContent = file ? 'Ganti' : 'Unggah';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.hidden = true;
  input.addEventListener('change', async () => {
    const picked = input.files?.[0];
    input.value = '';
    if (!picked) return;
    upload.textContent = 'Mengunggah…';
    try {
      const saved = await uploadGamerMedia(picked);
      if (kind === 'audio' ? mediaType(saved) !== 'audio' : mediaType(saved) === 'audio') {
        deleteGamerMedia(saved);
        throw new Error(kind === 'audio' ? 'Pilih file suara (MP3, WAV, atau OGG)' : 'Pilih gambar atau video');
      }
      onPick(saved);
    } catch (err) {
      toast(err.message);
      upload.textContent = file ? 'Ganti' : 'Unggah';
    }
  });
  upload.append(input);
  row.append(upload);
  if (file) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn ghost small';
    remove.textContent = 'Hapus';
    remove.addEventListener('click', onRemove);
    row.append(remove);
  }
  field.append(title, row);
  return field;
}

function renderGamerTriggers() {
  const list = $('gamerTrigList');
  const triggers = settings.gamer.triggers;
  list.replaceChildren();
  $('gamerTrigAdd').disabled = triggers.length >= GAMER_TRIGGER_MAX;
  if (!triggers.length) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.textContent = 'Belum ada trigger. Tambahkan satu, unggah animasinya, lalu tekan Tes untuk melihatnya di pratinjau.';
    list.append(empty);
    return;
  }
  triggers.forEach((t, index) => list.append(triggerCard(t, index)));
}

function triggerCard(t, index) {
  const card = document.createElement('div');
  card.className = 'ui-option trig-card space-y-3';
  const rerender = () => { changedGamerLive(); renderGamerTriggers(); };

  // Baris atas: aktif, nama, tes, hapus.
  const head = document.createElement('div');
  head.className = 'flex items-center gap-2 flex-wrap';
  const on = document.createElement('input');
  on.type = 'checkbox';
  on.checked = t.on;
  on.setAttribute('aria-label', 'Trigger aktif');
  on.addEventListener('change', () => { t.on = on.checked; changedGamerLive(); });
  const name = document.createElement('input');
  name.className = 'ui-input flex-1 min-w-0';
  name.maxLength = 30;
  name.placeholder = `Trigger ${index + 1}`;
  name.value = t.name;
  name.setAttribute('aria-label', 'Nama trigger');
  name.addEventListener('input', () => { t.name = name.value; changedGamerLive(); });
  const test = document.createElement('button');
  test.type = 'button';
  test.className = 'btn small primary';
  test.textContent = 'Tes';
  test.addEventListener('click', async () => {
    // Simpan dulu, supaya overlay membaca trigger yang terbaru.
    await pushSettings(false);
    soundRequest(`/api/gamer-test/trigger?id=${t.id}`, { method: 'POST' }).catch((err) => toast(err.message));
  });
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'btn ghost danger small';
  remove.textContent = 'Hapus';
  remove.addEventListener('click', () => {
    deleteGamerMedia(t.media);
    deleteGamerMedia(t.sound);
    settings.gamer.triggers.splice(index, 1);
    rerender();
  });
  head.append(on, name, test, remove);
  card.append(head);

  // Kapan
  const when = document.createElement('div');
  when.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
  when.append(selectField('Ketika', GAMER_TRIGGER_WHEN, t.when, (v) => { t.when = v; t.value = ''; rerender(); }));
  const whenDef = GAMER_TRIGGER_WHEN.find((w) => w.id === t.when);
  if (whenDef.value) {
    const field = document.createElement('label');
    field.className = 'field';
    const title = document.createElement('span');
    title.className = 'field-label';
    title.textContent = whenDef.value === 'number' ? 'Minimal diamond' : (t.when === 'chat' ? 'Kata di chat' : 'Nama gift');
    const input = document.createElement('input');
    input.className = 'ui-input';
    input.type = whenDef.value === 'number' ? 'number' : 'text';
    input.maxLength = 40;
    input.placeholder = whenDef.ph;
    input.value = t.value;
    input.addEventListener('input', () => { t.value = input.value.trim(); changedGamerLive(); });
    field.append(title, input);
    when.append(field);
  }
  card.append(when);

  // Media dan suara
  const media = document.createElement('div');
  media.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
  media.append(
    mediaPicker({
      label: 'Animasi (GIF, PNG, WebP, WebM, MP4)',
      accept: 'image/png,image/jpeg,image/webp,image/gif,video/webm,video/mp4',
      file: t.media,
      kind: 'visual',
      onPick: (file) => { deleteGamerMedia(t.media); t.media = file; rerender(); },
      onRemove: () => { deleteGamerMedia(t.media); t.media = ''; rerender(); },
    }),
    mediaPicker({
      label: 'Suara (MP3, WAV, OGG)',
      accept: 'audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg',
      file: t.sound,
      kind: 'audio',
      onPick: (file) => { deleteGamerMedia(t.sound); t.sound = file; rerender(); },
      onRemove: () => { deleteGamerMedia(t.sound); t.sound = ''; rerender(); },
    }),
  );
  card.append(media);

  // Teks
  const textField = document.createElement('label');
  textField.className = 'field';
  const textTitle = document.createElement('span');
  textTitle.className = 'field-label';
  textTitle.textContent = 'Teks (boleh kosong)';
  const text = document.createElement('input');
  text.className = 'ui-input';
  text.maxLength = 80;
  text.placeholder = '{user} kirim {gift}!';
  text.value = t.text;
  text.addEventListener('input', () => { t.text = text.value; changedGamerLive(); });
  textField.append(textTitle, text);
  card.append(textField);

  // Tampilan
  const look = document.createElement('div');
  look.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
  look.append(
    selectField('Animasi masuk', GAMER_ANIM_IN.filter((a) => a.id), t.anim, (v) => { t.anim = v; changedGamerLive(); }),
    selectField('Posisi', GAMER_TRIGGER_POSITIONS, t.pos, (v) => { t.pos = v; rerender(); }),
  );
  card.append(look);
  const ranges = document.createElement('div');
  ranges.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';
  if (t.pos !== 'full') {
    ranges.append(rangeField('Ukuran', { min: 10, max: 100, step: 5, value: t.size, format: (v) => `${v}% lebar layar` }, (v) => { t.size = v; changedGamerLive(); }));
  }
  ranges.append(
    rangeField('Lama tampil', { min: 1, max: 30, value: t.dur, format: (v) => `${v} detik` }, (v) => { t.dur = v; changedGamerLive(); }),
    rangeField('Volume', { min: 0, max: 100, step: 5, value: t.volume, format: (v) => `${v}%` }, (v) => { t.volume = v; changedGamerLive(); }),
  );
  card.append(ranges);
  card.append(checkField('Tetap tampilkan alert bawaan', t.keepAlert, (v) => { t.keepAlert = v; changedGamerLive(); }));
  return card;
}

function gamerPartCustomized(partId) {
  const st = settings.gamer.style[partId];
  const custom = st.acc || st.acc2 || st.text || st.bg || st.font || st.plain || st.img;
  return Boolean(custom || GAMER_TEXT_FIELDS[partId].some((f) => settings.gamer.texts[f.id] || settings.gamer.hide.includes(f.id)));
}

function changedGamer() {
  saveSettings();
  renderLinks();
  refreshPreviewSoon();
}

function bindGamer() {
  renderGamerControls();
  const onInput = (id, key, transform, outId, out) => {
    $(id).addEventListener('input', () => {
      settings.gamer[key] = transform($(id).value);
      if (outId) $(outId).textContent = out(settings.gamer[key]);
      changedGamer();
    });
  };
  onInput('gamerCamW', 'camw', Number, 'gamerCamWOut', (v) => `${v}px`);
  onInput('gamerDuration', 'duration', Number, 'gamerDurationOut', (v) => `${v} detik`);
  onInput('gamerAccent', 'accent', (v) => v, null);
  $('gamerAccent').addEventListener('input', () => { $('gamerAccentAuto').disabled = false; });
  // Target gift disimpan saat kolom selesai diisi, supaya angka setengah jadi tidak langsung dipakai.
  $('gamerGoal').addEventListener('change', () => {
    settings.gamer.goal = clampTo(Math.round(Number($('gamerGoal').value)) || 1000, { min: 10, max: 100000 });
    $('gamerGoal').value = settings.gamer.goal;
    changedGamer();
  });
  $('gamerFeedChat').addEventListener('change', () => {
    settings.gamer.feedChat = $('gamerFeedChat').checked;
    changedGamer();
  });
  $('gamerFxTest').addEventListener('click', testGamerFx);
  $('gamerTestLevel').addEventListener('click', () => {
    soundRequest('/api/gamer-test/level', { method: 'POST' }).catch((err) => toast(err.message));
  });
  $('gamerTrigAdd').addEventListener('click', () => {
    if (settings.gamer.triggers.length >= GAMER_TRIGGER_MAX) return;
    settings.gamer.triggers.push(...normalizeTriggers([{ when: 'gift' }]));
    changedGamerLive();
    renderGamerTriggers();
  });
  $('gamerAccentAuto').addEventListener('click', () => {
    settings.gamer.accent = '';
    renderGamerControls();
    changedGamer();
  });
  // Reset kustom satu bagian. Gambar yang sudah diunggah ikut dihapus dari server.
  $('gamerStyleReset').addEventListener('click', async () => {
    const partId = gamerEditPart;
    const st = settings.gamer.style[partId];
    if (st.img) {
      try {
        await soundRequest(`/api/overlay-bg/gamer-${partId}`, { method: 'DELETE' });
      } catch (err) {
        return toast(err.message);
      }
    }
    settings.gamer.style[partId] = { ...GAMER_STYLE_DEFAULTS };
    for (const f of GAMER_TEXT_FIELDS[partId]) delete settings.gamer.texts[f.id];
    const partTexts = new Set(GAMER_TEXT_FIELDS[partId].map((f) => f.id));
    settings.gamer.hide = settings.gamer.hide.filter((id) => !partTexts.has(id));
    renderGamerStyleEditor();
    changedGamer();
    toast('Bagian ini kembali ke template');
  });
  // Chat hanya tampil di overlay gamer kalau "Tampilkan chat di killfeed" aktif. Kalau masih mati, tombol tes
  // menyalakannya dulu dan menunggu pratinjau tersambung lagi, supaya chat tes benar-benar terlihat.
  $('gamerTestChat').addEventListener('click', async () => {
    const button = $('gamerTestChat');
    button.disabled = true;
    try {
      await showGamerChat();
      await api('/api/test/chat', {});
    } catch (err) {
      toast(err.message);
    } finally {
      button.disabled = false;
    }
  });
  $('gamerPosReset').addEventListener('click', () => {
    settings.gamer.pos[settings.gamer.format] = {};
    renderGamerControls();
    changedGamer();
    toast('Posisi dan ukuran kembali ke tata letak template');
  });
  // Posisi dari drag di pratinjau. Pratinjau sudah menampilkan posisi baru, jadi tidak perlu dimuat ulang.
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin) return;
    const data = event.data;
    if (data?.type === 'gamer-rects' && data.parts && typeof data.parts === 'object') {
      gamerRects = data.parts;
      for (const [part, pos] of Object.entries(gamerRects)) {
        if (!settings.gamer.pos[gamerFormat(settings.gamer.format).id][part]) syncPosRow(part, pos);
      }
      return;
    }
    if (data?.type === 'gamer-select' && GAMER_PARTS.some((p) => p.id === data.part)) {
      gamerSelectedPart = data.part;
      for (const r of document.querySelectorAll('#gamerPosGrid .pos-row')) r.classList.toggle('is-selected', r.dataset.part === data.part);
      return;
    }
    if (data?.type !== 'gamer-pos' || !GAMER_PARTS.some((p) => p.id === data.part)) return;
    const x = Number(data.x);
    const y = Number(data.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const fmt = gamerFormat(settings.gamer.format);
    settings.gamer.pos[fmt.id][data.part] = { x: clampTo(Math.round(x), { min: 0, max: fmt.w }), y: clampTo(Math.round(y), { min: 0, max: fmt.h }) };
    const scale = gamerScale(data.s);
    if (scale !== 1) settings.gamer.pos[fmt.id][data.part].s = scale;
    syncPosRow(data.part, { ...settings.gamer.pos[fmt.id][data.part], s: scale });
    $('gamerPosReset').disabled = false;
    saveSettings();
    renderLinks();
  });
}

// ---- Tema global: satu pilihan untuk chat, alert, musik, running teks, dan papan skor ----

// The global theme that every overlay currently matches. Null means the overlays are mixed (custom).
function matchingGlobalTheme() {
  return GLOBAL_THEMES.find((t) => settings.template === t.chat
    && settings.spotifyTemplate === t.music
    && settings.youtubeTemplate === t.music
    && settings.runningTexts.every((item) => item.template === t.running)
    && settings.board.theme === t.board) ?? null;
}

// Sets the template of every overlay at once. Each overlay can still be changed on its own page afterwards.
function applyGlobalTheme(id) {
  const theme = GLOBAL_THEMES.find((t) => t.id === id);
  if (!theme) return;
  settings.template = theme.chat;
  settings.spotifyTemplate = theme.music;
  settings.youtubeTemplate = theme.music;
  for (const item of settings.runningTexts) item.template = theme.running;
  settings.board.theme = theme.board;
  saveSettings();
  markChatCards();
  renderSample();
  renderNowPlayingTemplates('nowplaying');
  renderNowPlayingTemplates('youtube');
  renderRunningText();
  renderBoardControls();
  renderLinks();
  renderSummaries();
  refreshPreview();
  toast(`Tema ${theme.label} dipakai di semua overlay`);
}

function renderGlobalTheme() {
  const wrap = $('globalThemeChips');
  const status = $('globalThemeStatus');
  if (!wrap || !status) return;
  const current = matchingGlobalTheme();
  wrap.replaceChildren();
  for (const theme of GLOBAL_THEMES) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.type = 'button';
    chip.title = theme.hint;
    chip.setAttribute('role', 'radio');
    chip.setAttribute('aria-checked', String(current?.id === theme.id));
    chip.textContent = theme.label;
    chip.addEventListener('click', () => applyGlobalTheme(theme.id));
    wrap.append(chip);
  }
  status.textContent = current
    ? `Semua overlay memakai tema ${current.label}. Mengubah satu overlay akan membuatnya custom.`
    : 'Campuran: tiap overlay diatur sendiri (custom). Pilih tema di atas untuk menyamakan semua overlay.';
}

function bindBoard() {
  // The board's fonts. 'default' is the system font here, since a board has no template of its own.
  for (const id of ['boardFont', 'boardTitleFont']) {
    for (const f of RUNNING_TEXT_FONTS) $(id).append(new Option(f.id === 'default' ? 'Huruf sistem' : f.label, f.id));
  }
  renderBoardControls();
  const onInput = (id, key, transform, outId, out) => {
    $(id).addEventListener('input', () => {
      settings.board[key] = transform($(id).value);
      if (outId) $(outId).textContent = out(settings.board[key]);
      changedBoard();
    });
  };
  onInput('boardN', 'n', Number, 'boardNOut', (v) => v);
  onInput('boardSize', 'size', Number, 'boardSizeOut', (v) => `${v}px`);
  onInput('boardColor', 'color', (v) => v, null);
  onInput('boardAccent', 'accent', (v) => v, null);
  onInput('boardBg', 'bg', (v) => v, null);
  onInput('boardBga', 'bga', Number, 'boardBgaOut', (v) => `${v}%`);
  onInput('boardTitleColor', 'titleColor', (v) => v, null);
  onInput('boardTitleGift', 'titleGift', (v) => v.trim(), null);
  // Font pickers: a change re-reads the same settings, so the links and previews use the new font.
  for (const [id, key] of [['boardFont', 'font'], ['boardTitleFont', 'titleFont']]) {
    $(id).addEventListener('change', () => {
      settings.board[key] = $(id).value;
      changedBoard();
    });
  }
  $('boardTitleColorAuto').addEventListener('click', () => {
    settings.board.titleColor = '';
    renderBoardControls();
    changedBoard();
  });
  onInput('boardTitleTap', 'titleTap', (v) => v.trim(), null);

  $('boardReset').addEventListener('click', async () => {
    try {
      await api('/api/board/reset', {});
      toast('Papan skor dimulai dari nol');
    } catch (err) {
      toast(err.message);
    }
  });
  $('boardTest').addEventListener('click', async () => {
    try {
      await api('/api/board/sample', {});
      toast('Contoh dikirim ke overlay. Skor asli tidak berubah.');
    } catch (err) {
      toast(err.message);
    }
  });
}

function bindSoundboard() {
  const grid = $('soundGrid');
  grid.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const slot = Number(button.dataset.slot);
    try {
      if (button.dataset.action === 'play') {
        await soundRequest('/api/soundboard/play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot, volume: soundVolume() }),
        });
      } else if (button.dataset.action === 'remove') {
        await soundRequest(`/api/soundboard/${slot}/file`, { method: 'DELETE' });
        await loadSoundboard();
        toast('Suara dihapus');
      }
    } catch (err) {
      toast(err.message);
    }
  });

  grid.addEventListener('change', async (event) => {
    const input = event.target;
    const slot = Number(input.dataset.slot);
    try {
      if (input.dataset.action === 'upload') {
        const picked = input.files?.[0];
        input.value = '';
        if (!picked) return;
        if (picked.size > SOUND_MAX_MB * 1024 * 1024) return toast(`File terlalu besar, maksimal ${SOUND_MAX_MB} MB`);
        // The file goes up as the raw body. The server checks the contents before it keeps the file.
        await soundRequest(`/api/soundboard/${slot}/file`, {
          method: 'POST',
          headers: { 'Content-Type': picked.type || 'application/octet-stream' },
          body: picked,
        });
        await loadSoundboard();
        toast('Suara diunggah');
      } else if (input.dataset.action === 'name') {
        await soundRequest(`/api/soundboard/${slot}/name`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: input.value.trim() }),
        });
        await loadSoundboard();
      }
    } catch (err) {
      toast(err.message);
    }
  });

  $('soundVolume').addEventListener('input', () => {
    $('soundVolumeOut').textContent = `${$('soundVolume').value}%`;
  });
  $('soundStop').addEventListener('click', () => {
    api('/api/soundboard/stop', {}).catch((err) => toast(err.message));
  });
}

// ---- Template custom: background, warna, dan font sendiri untuk overlay lagu (Spotify dan YT Music) ----

function renderNpCustom() {
  $('npBgColor').value = settings.npBgColor;
  $('npTextColor').value = settings.npTextColor;
  $('npAccentColor').value = settings.npAccentColor;
  $('npFont').value = settings.npFont;
  const preview = $('npBgPreview');
  preview.style.backgroundColor = settings.npBgColor;
  preview.style.backgroundImage = settings.npBgVer ? `url("/api/nowplaying/bg?v=${settings.npBgVer}")` : 'none';
  $('npBgRemove').disabled = !settings.npBgVer;
}

function changedNpCustom() {
  saveSettings();
  renderNpCustom();
  renderLinks();
  refreshPreviewSoon();
}

function bindNpCustom() {
  const font = $('npFont');
  for (const f of RUNNING_TEXT_FONTS) font.append(new Option(f.label, f.id));
  for (const [id, key] of [['npBgColor', 'npBgColor'], ['npTextColor', 'npTextColor'], ['npAccentColor', 'npAccentColor']]) {
    $(id).addEventListener('input', () => {
      settings[key] = $(id).value;
      changedNpCustom();
    });
  }
  font.addEventListener('change', () => {
    settings.npFont = font.value;
    changedNpCustom();
  });

  $('npBgFile').addEventListener('change', async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    if (picked.size > 3 * 1024 * 1024) return toast('Background terlalu besar, maksimal 3 MB');
    try {
      await soundRequest('/api/nowplaying/bg', {
        method: 'POST',
        headers: { 'Content-Type': picked.type || 'application/octet-stream' },
        body: picked,
      });
      // A new version makes the overlay load the new picture.
      settings.npBgVer = Date.now();
      changedNpCustom();
      toast('Background diunggah');
    } catch (err) {
      toast(err.message);
    }
  });
  $('npBgRemove').addEventListener('click', async () => {
    try {
      await soundRequest('/api/nowplaying/bg', { method: 'DELETE' });
      settings.npBgVer = 0;
      changedNpCustom();
      toast('Background dihapus');
    } catch (err) {
      toast(err.message);
    }
  });
  renderNpCustom();
}

// ---- Template Spotify ----

// Kartu template Spotify dibuat dari daftar yang sama dengan overlay, dengan kelas np-* yang sama.
// Semua ukuran .np memakai em, jadi font-size yang kecil membuat kartu contoh ini ikut mengecil.
// Spotify dan YT Music masing-masing punya grid dan pilihan template sendiri.
const NOWPLAYING_SOURCES = {
  nowplaying: { grid: 'spotifyGrid', templateKey: 'spotifyTemplate' },
  youtube: { grid: 'ytGrid', templateKey: 'youtubeTemplate' },
};

// Contoh lagu untuk kartu template gaya lirik.
const NP_SAMPLE = { title: 'Lagu Contoh Malam Ini', artist: 'Nama Artis', playing: true };

function renderNowPlayingTemplates(key) {
  const { grid: gridId, templateKey } = NOWPLAYING_SOURCES[key];
  const grid = $(gridId);
  grid.replaceChildren();
  for (const template of NOWPLAYING_TEMPLATES) {
    const on = settings[templateKey] === template.id;
    const card = document.createElement('button');
    card.className = `ui-option${on ? ' is-on' : ''}`;
    card.type = 'button';
    card.dataset.template = template.id;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(on));

    const thumb = document.createElement('div');
    thumb.className = 'h-20 rounded-[10px] bg-[#2a2a2e] flex items-center justify-center overflow-hidden px-2';
    const np = document.createElement('div');
    np.className = `np np-${template.id}`;
    np.style.fontSize = '6px';
    const art = document.createElement('div');
    art.className = 'art';
    const info = document.createElement('div');
    info.className = 'info';
    const state = document.createElement('div');
    state.className = 'state';
    state.textContent = 'Sedang diputar';
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = 'Lagu Contoh';
    const artist = document.createElement('div');
    artist.className = 'artist';
    artist.textContent = 'Nama Artis';
    info.append(state, title, artist);
    np.append(art, info);
    // Template gaya lirik dibangun oleh npStyles.js, sama dengan overlay, tapi tanpa animasi.
    if (isNpStyle(template.id)) {
      np.style.fontSize = '4px';
      renderNpStyle(np, NP_SAMPLE, template.id);
    }
    thumb.append(np);

    const name = document.createElement('div');
    name.className = 'mt-2 text-[12px] font-bold';
    name.textContent = template.label;
    const hint = document.createElement('div');
    hint.className = 'text-[10px] opacity-60';
    hint.textContent = template.hint;

    card.append(thumb, name, hint);
    card.addEventListener('click', () => selectNowPlayingTemplate(key, template.id));
    grid.append(card);
    // Hati dan kamera kode perlu ukuran, jadi ditata setelah kartu ada di halaman.
    if (isNpStyle(template.id)) layoutNpStyle(np, template.id);
  }
}

function selectNowPlayingTemplate(key, id) {
  const template = NOWPLAYING_TEMPLATES.find((t) => t.id === id);
  settings[NOWPLAYING_SOURCES[key].templateKey] = id;
  saveSettings();
  renderNowPlayingTemplates(key);
  renderLinks();
  refreshPreview();
  toast(`Template ${OVERLAYS[key].label} ${template.label} dipakai`);
}

// ---- Animasi dan warna (chat dan alert) ----

function refreshChatStyle() {
  saveSettings();
  renderSample();
  renderLinks();
  renderSummaries();
  refreshPreviewSoon();
}

function renderAnims() {
  for (const wrap of document.querySelectorAll('.js-anims')) {
    wrap.replaceChildren();

    for (const anim of CHAT_ANIMATIONS) {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.type = 'button';
      chip.dataset.anim = anim.id;
      chip.setAttribute('role', 'radio');
      chip.setAttribute('aria-checked', String(chatStyle().anim === anim.id));
      chip.textContent = anim.label;
      chip.addEventListener('click', () => {
        settings.anim = anim.id;
        renderAnims();
        refreshChatStyle();
      });
      wrap.append(chip);
    }
  }
}

// Mode chat: riwayat atau satu pesan terbaru. Durasi tampil hanya dipakai di mode satu pesan.
function renderChatMode() {
  for (const wrap of document.querySelectorAll('.js-chatmode')) {
    wrap.replaceChildren();
    for (const mode of CHAT_MODES) {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.type = 'button';
      chip.dataset.mode = mode.id;
      chip.setAttribute('role', 'radio');
      chip.setAttribute('aria-checked', String(settings.chatMode === mode.id));
      chip.textContent = mode.label;
      chip.addEventListener('click', () => {
        settings.chatMode = mode.id;
        renderChatMode();
        saveSettings();
        renderLinks();
        renderSummaries();
        refreshPreviewSoon();
      });
      wrap.append(chip);
    }
  }
  for (const field of document.querySelectorAll('.js-chathold-field')) {
    field.classList.toggle('dimmed', settings.chatMode !== 'latest');
  }
}

// Perataan untuk chat dan alert. Setiap halaman punya pilihannya sendiri.
function renderAlign() {
  for (const [selector, key] of [['.js-chatalign', 'chatAlign'], ['.js-alertalign', 'alertAlign']]) {
    for (const wrap of document.querySelectorAll(selector)) {
      wrap.replaceChildren();
      for (const option of CHAT_ALIGNS) {
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.type = 'button';
        chip.setAttribute('role', 'radio');
        chip.setAttribute('aria-checked', String(settings[key] === option.id));
        chip.textContent = option.label;
        chip.addEventListener('click', () => {
          settings[key] = option.id;
          renderAlign();
          saveSettings();
          renderLinks();
          renderSample();
          refreshPreviewSoon();
        });
        wrap.append(chip);
      }
    }
  }
}

// Posisi nama penonton: di samping komentar, atau di atas.
const CHAT_NAME_POSITIONS = [
  { id: 'side', label: 'Di samping' },
  { id: 'top', label: 'Di atas' },
];

function renderChatNames() {
  for (const wrap of document.querySelectorAll('.js-chatnames')) {
    wrap.replaceChildren();
    for (const option of CHAT_NAME_POSITIONS) {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.type = 'button';
      chip.setAttribute('role', 'radio');
      chip.setAttribute('aria-checked', String(settings.chatNames === option.id));
      chip.textContent = option.label;
      chip.addEventListener('click', () => {
        settings.chatNames = option.id;
        renderChatNames();
        saveSettings();
        renderLinks();
        renderSample();
        refreshPreviewSoon();
      });
      wrap.append(chip);
    }
  }
}

// Kartu gradasi: contoh chat di atas latar gradasi, supaya hasilnya terlihat sebelum dipilih.
function renderGradients() {
  for (const wrap of document.querySelectorAll('.js-gradients')) {
    wrap.replaceChildren();
    const current = chatStyle().gradient;

    for (const gradient of CHAT_GRADIENTS) {
      const card = document.createElement('button');
      card.className = 'tpl grad-card';
      card.type = 'button';
      card.dataset.gradient = gradient.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(current === gradient.id));
      card.addEventListener('click', () => {
        settings.gradient = gradient.id;
        renderGradients();
        renderColorControls();
        refreshChatStyle();
      });

      const thumb = document.createElement('div');
      thumb.className = 'tpl-thumb grad-thumb';
      if (gradient.from) thumb.style.background = `linear-gradient(135deg, ${gradient.from}, ${gradient.to})`;
      const sample = document.createElement('div');
      sample.className = `chat tpl-${settings.template}${settings.chatNames === 'top' ? ' names-top' : ''}`;
      // The card shows the gradient behind the sample, so the sample itself uses no gradient.
      applyStyle(sample, { ...chatStyle(), gradient: 'none' });
      sample.append(chatRow(SAMPLE_CHAT[1]));
      thumb.append(sample);

      const name = document.createElement('span');
      name.className = 'tpl-name';
      name.textContent = gradient.label;
      card.append(thumb, name);
      wrap.append(card);
    }
  }
}

function renderColorControls() {
  const style = chatStyle();
  for (const box of document.querySelectorAll('.js-custom-colors')) box.checked = style.custom;
  for (const input of document.querySelectorAll('.js-color')) {
    input.value = style[input.dataset.key];
    // A gradient replaces the background color, so the background picker has no effect while one is chosen.
    input.disabled = !style.custom || (input.dataset.key === 'bg' && style.gradient !== 'none');
  }
}

function bindAnimDur() {
  for (const input of document.querySelectorAll('.js-animdur')) {
    input.value = chatStyle().dur;
    input.closest('.field').querySelector('.js-animdur-out').textContent = `${input.value} ms`;

    input.addEventListener('input', () => {
      settings.dur = Number(input.value);
      // Keep the chat and alert sliders in step, since they edit the same setting.
      for (const other of document.querySelectorAll('.js-animdur')) {
        other.value = input.value;
        other.closest('.field').querySelector('.js-animdur-out').textContent = `${input.value} ms`;
      }
      refreshChatStyle();
    });
  }
}

// ---- Perspektif overlay ----

function clampTo(value, { min, max }) {
  return Math.min(max, Math.max(min, value));
}

function normalizeAxes(value = {}) {
  return {
    rx: clampTo(Number(value?.rx) || 0, PERSPECTIVE_LIMITS.tilt),
    ry: clampTo(Number(value?.ry) || 0, PERSPECTIVE_LIMITS.tilt),
    depth: clampTo(Number(value?.depth) || DEFAULT_PERSPECTIVE.depth, PERSPECTIVE_LIMITS.depth),
  };
}

function normalizePersp(saved = {}) {
  const result = {};
  for (const key of PERSP_KEYS) result[key] = normalizeAxes(saved?.[key]);
  return result;
}

function perspOutput(axis, value) {
  return axis === 'depth' ? `${value} px` : `${value}°`;
}

function renderPerspective(key) {
  const persp = perspOf(key);
  for (const input of document.querySelectorAll(`.js-persp[data-persp="${key}"]`)) {
    const axis = input.dataset.axis;
    input.value = persp[axis];
    input.closest('.field').querySelector('.js-persp-out').textContent = perspOutput(axis, persp[axis]);
  }
}

function refreshPerspective(key) {
  saveSettings();
  renderLinks();
  refreshPreviewSoon();
}

function bindPerspective() {
  for (const key of PERSP_TARGETS) renderPerspective(key);

  for (const input of document.querySelectorAll('.js-persp')) {
    input.addEventListener('input', () => {
      const key = input.dataset.persp;
      const axis = input.dataset.axis;
      perspOf(key)[axis] = Number(input.value);
      input.closest('.field').querySelector('.js-persp-out').textContent = perspOutput(axis, Number(input.value));
      refreshPerspective(key);
    });
  }

  for (const button of document.querySelectorAll('.js-persp-reset')) {
    button.addEventListener('click', () => {
      const key = button.dataset.persp;
      Object.assign(perspOf(key), DEFAULT_PERSPECTIVE);
      renderPerspective(key);
      refreshPerspective(key);
    });
  }
}

// ---- Events ----

// Shared by the start card and the Koneksi card, so both fill the same username.
async function connectTo(username) {
  $('error').textContent = '';
  $('welcomeError').textContent = '';
  settings.username = username;
  saveSettings();
  $('username').value = username;
  $('welcomeUsername').value = username;
  try {
    renderStatus(await api('/api/connect', { username }));
  } catch (err) {
    renderStatus({ state: 'error', error: err.message });
  }
}

// The username is remembered as it is typed, not only when connecting.
for (const id of ['username', 'welcomeUsername']) {
  $(id).addEventListener('input', () => {
    settings.username = $(id).value.trim();
    saveSettings();
  });
}

$('connectForm').addEventListener('submit', (event) => {
  event.preventDefault();
  connectTo($('username').value.trim());
});

$('welcomeForm').addEventListener('submit', (event) => {
  event.preventDefault();
  connectTo($('welcomeUsername').value.trim());
});

$('welcomeSkip').addEventListener('click', () => {
  skipWelcome = true;
  renderView(previousState);
});

$('disconnect').addEventListener('click', async () => {
  try {
    renderStatus(await api('/api/disconnect', {}));
  } catch (err) {
    $('error').textContent = err.message;
  }
});

for (const button of document.querySelectorAll('.js-reload')) {
  button.addEventListener('click', () => refreshPreview());
}

// Chat tes di killfeed hanya terlihat kalau "Tampilkan chat di killfeed" aktif, jadi dinyalakan dulu
// dan pratinjaunya ditunggu sampai selesai dimuat.
async function showGamerChat() {
  if (settings.gamer.feedChat) return;
  settings.gamer.feedChat = true;
  $('gamerFeedChat').checked = true;
  saveSettings();
  renderLinks();
  const frame = document.querySelector('[data-frame="gamer"]');
  await new Promise((resolve) => {
    frame.addEventListener('load', resolve, { once: true });
    clearTimeout(previewTimer);
    refreshPreview();
    setTimeout(resolve, 4000);
  });
  // Waktu untuk overlay tersambung ke server setelah dimuat ulang.
  await new Promise((resolve) => setTimeout(resolve, 900));
  toast('Chat di killfeed dinyalakan');
}

// Chat yang diketik sendiri. Namanya tetap terisi setelah dikirim, jadi beberapa chat bisa dikirim berurutan.
for (const form of document.querySelectorAll('.chat-test')) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { name, text } = form.elements;
    if (!text.value.trim()) return toast('Ketik isi chatnya dulu');
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      if (form.dataset.gamer) await showGamerChat();
      await api('/api/test/chat', { name: name.value, text: text.value });
      text.value = '';
    } catch (err) {
      toast(err.message);
    } finally {
      button.disabled = false;
      text.focus();
    }
  });
}

for (const button of document.querySelectorAll('[data-test]')) {
  button.addEventListener('click', () => {
    api(`/api/test/${button.dataset.test}`, {}).catch((err) => {
      $('error').textContent = err.message;
      toast(err.message);
    });
  });
}

for (const box of document.querySelectorAll('.js-custom-colors')) {
  box.addEventListener('change', () => {
    settings.custom = box.checked;
    renderColorControls();
    refreshChatStyle();
  });
}

for (const input of document.querySelectorAll('.js-color')) {
  input.addEventListener('input', () => {
    settings[input.dataset.key] = input.value;
    refreshChatStyle();
  });
}

$('spotifyForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const status = await api('/api/spotify/config', { clientId: $('spotifyClientId').value.trim() });
    renderSpotify(status);
    toast('Client ID Spotify disimpan');
  } catch (err) {
    $('spotifyText').textContent = err.message;
  }
});

// The login page redirects back here, so this is a full navigation, not a fetch.
$('spotifyConnect').addEventListener('click', () => {
  // Spotify sends the browser back to PUBLIC_URL. On any other address the login cookie is
  // missing there and the connection fails, so stop before leaving. Only the browser knows the
  // real address; behind a proxy the server sees its own.
  if (publicUrl && publicUrl !== location.origin) {
    $('spotifyText').textContent = `Callback Spotify mengarah ke ${publicUrl}, tapi panel dibuka di ${location.origin}. Atur PUBLIC_URL di .env server sesuai alamat panel, lalu restart server.`;
    return;
  }
  location.href = '/api/spotify/login';
});

$('spotifyDisconnect').addEventListener('click', async () => {
  try {
    renderSpotify(await api('/api/spotify/disconnect', {}));
  } catch (err) {
    $('error').textContent = err.message;
  }
});


$('autoQueue').addEventListener('change', async () => {
  try {
    const data = await api('/api/music/autoqueue', { enabled: $('autoQueue').checked });
    $('autoQueue').checked = data.autoQueue;
    toast(data.autoQueue ? 'Request masuk antrean Spotify otomatis' : 'Request hanya masuk daftar');
  } catch (err) {
    $('autoQueue').checked = !$('autoQueue').checked;
    toast(err.message);
  }
});

$('queueClear').addEventListener('click', async () => {
  try {
    renderQueue(await api('/api/queue/clear', {}));
  } catch (err) {
    toast(err.message);
  }
});

$('clearFeed').addEventListener('click', async () => {
  try {
    await api('/api/feed/clear', {});
  } catch (err) {
    toast(err.message);
    return;
  }
  $('feed').replaceChildren();
  const empty = document.createElement('li');
  empty.className = 'empty';
  empty.textContent = 'Aktivitas dibersihkan.';
  $('feed').append(empty);
});

connectHub((msg) => {
  switch (msg.type) {
    case 'status':
      return renderStatus(msg);
    case 'viewers':
      $('viewers').textContent = msg.count.toLocaleString('id-ID');
      return;
    case 'spotify':
      return renderSpotify(msg);
    case 'nowplaying':
      latestTrack[msg.source] = msg.nowPlaying;
      return renderLyricsNow();
    case 'youtube':
      return renderYouTube(msg);
    case 'player':
      return dockPlayer?.command(msg);
    case 'queue':
      return renderQueue(msg.items);
    case 'chat':
    case 'gift':
    case 'follow':
    case 'share':
      counts[msg.type] += 1;
      renderCounts();
      addFeed(msg);
      return;
    default:
      return;
  }
});

// ---- Tema siang dan malam ----

// Pilihan disimpan di browser ini. Kalau belum pernah dipilih, panel mengikuti tema sistem.
// Kelas "dark" di <html> dipakai template untuk varian dark:, dan data-theme untuk token warna.
const THEME_KEY = 'streamover.theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function currentTheme() {
  const saved = readLocal(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return systemDark.matches ? 'dark' : 'light';
}

function applyTheme() {
  const theme = currentTheme();
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  const toggle = $('themeToggle');
  const label = theme === 'dark' ? 'Ganti ke mode siang' : 'Ganti ke mode malam';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  toggle.setAttribute('aria-pressed', String(theme === 'dark'));
}

$('themeToggle').addEventListener('click', () => {
  writeLocal(THEME_KEY, currentTheme() === 'dark' ? 'light' : 'dark');
  applyTheme();
});

systemDark.addEventListener('change', () => {
  if (readLocal(THEME_KEY) !== 'light' && readLocal(THEME_KEY) !== 'dark') applyTheme();
});

applyTheme();

// ---- Start ----

// Load the saved settings before anything is drawn, so every control shows the saved values.
await loadSettings();
// The overlay key has to be known before the overlay links are drawn.
await loadSession();
// Overlay di OBS disamakan dengan pengaturan yang tersimpan, misalnya setelah panel diperbarui.
if (settingsLoaded) saveSettings();

bindSetting('size', 'size', 'sizeOut');
bindSetting('max', 'max', 'maxOut');
bindSetting('chatHold', 'chatHold', 'chatHoldOut');
renderChatMode();
renderChatNames();
renderAlign();
bindSetting('duration', 'duration', 'durOut');
bindRunningText();
bindAnimDur();
bindPerspective();
bindLibrary();
bindNpOptions();
bindLyricsStyle();
renderLyricsTemplates();
bindLyricsEffects();
bindNpCustom();
bindOverlayBg();
bindSoundSlots();
bindLyricsPicker();
bindTts();
bindSoundboard();
bindBoard();
bindStreamers();
bindGamer();

renderAnims();
renderGradients();
renderColorControls();

$('username').value = settings.username;
$('welcomeUsername').value = $('username').value;
renderCounts();
bindChatCards();
markChatCards();
renderNowPlayingTemplates('nowplaying');
renderNowPlayingTemplates('youtube');
renderGlobalTheme();
renderSample();
renderLinks();
renderSummaries();
for (const stage of document.querySelectorAll('.stage')) new ResizeObserver(fitStages).observe(stage);
fitStages();
window.addEventListener('hashchange', route);
route();

api('/api/status').then(renderStatus).catch(() => {});

// Spotify login returns here with ?spotify=connected or ?spotify=error&message=...
const spotifyResult = new URLSearchParams(location.search);
const spotifyError = spotifyResult.get('spotify') === 'error'
  ? spotifyResult.get('message') || 'Gagal menghubungkan Spotify'
  : '';
if (spotifyResult.get('spotify') === 'connected') toast('Spotify terhubung');
if (spotifyResult.has('spotify')) history.replaceState(null, '', `/${location.hash}`);

api('/api/spotify/status')
  .then((status) => renderSpotify(spotifyError ? { ...status, error: spotifyError } : status))
  .catch(() => {});

// The chosen way of playing and the play order, as the server has them.
function loadMusicStatus() {
  api('/api/music/status')
    .then((status) => {
      $('autoQueue').checked = status.autoQueue === true;
      ytMode = status.ytMode === 'extension' ? 'extension' : 'player';
      playOrder = status.playOrder === 'shuffle' ? 'shuffle' : 'playlist';
      renderYtMode();
    })
    .catch(() => {});
}
loadMusicStatus();

api('/api/library').then(setLibrary).catch(() => {});

// Recent activity from earlier visits. The server returns newest first; the list shows the
// newest at the top, so the oldest one is added first.
api('/api/queue').then(renderQueue).catch(() => {});

api('/api/feed?limit=60')
  .then((events) => {
    for (const event of events.reverse()) addFeed(event);
  })
  .catch(() => {});
