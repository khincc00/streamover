import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { LiveSession } from './src/liveSession.js';
import { createHub } from './src/hub.js';
import { SAMPLES } from './src/samples.js';
import { SpotifySession } from './src/spotify.js';
import { lyricsFor, lyricsById, searchLyrics } from './src/lyrics.js';
import { YouTubeMusicBridge } from './src/ytmusic.js';
import { UserStore } from './src/users.js';
import { FeedBuffer } from './src/feed.js';
import { RequestQueue, parseRequest } from './src/queue.js';
import { MusicLibrary } from './src/library.js';
import { Leaderboard, BOARDS, SAMPLE_BOARDS } from './src/leaderboard.js';
import { searchVideo, searchVideos, checkEmbeddable, oembedInfo, parseVideoId, parsePlaylistId, isMixId, fetchPlaylistItems, fetchPlaylistPage, fetchEmbeddableIds, fetchEmbeddableIdsWithoutKey } from './src/youtube.js';
import { SESSION_COOKIE, sessionTokenFrom, tooManyAttempts } from './src/auth.js';
import { normalizeAlertFx, normalizeTriggers, GAMER_MEDIA_RE, GAMER_TRIGGER_MAX } from './public/shared/gamerTemplates.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
// Where the server listens. The default is only this computer. On a server, set HOST=0.0.0.0.
const HOST = process.env.HOST || '127.0.0.1';
// The address a browser uses to reach the server. Spotify's redirect goes here.
const PUBLIC_URL = (process.env.PUBLIC_URL || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
// Needed only to find chat requests on YouTube. Playlist songs use links, so they don't need it.
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';
const PANEL_SETTING_KEYS = [
  'size', 'max', 'chatMode', 'chatHold', 'chatNames', 'duration', 'template', 'spotifyTemplate', 'youtubeTemplate', 'anim', 'dur',
  'custom', 'accent', 'text', 'bg', 'gradient', 'persp', 'username',
  'runningTexts', 'runningSelected', 'npFit', 'npAlign', 'npWidth', 'lyricsTemplate', 'lyricsCodeBg', 'lyricsFont', 'lyricsColor', 'lyricsShadow', 'lyricsStroke', 'lyricsStrokeColor', 'lyricsGlow',
  'npBgColor', 'npTextColor', 'npAccentColor', 'npFont', 'npBgVer', 'chatBg', 'chatBgVer', 'runBgVer',
  'chatSnd', 'chatSndVol', 'chatSndVer', 'alertSnd', 'alertSndVol', 'alertSndVer',
  'ttsChat', 'ttsAlert', 'ttsJoin', 'ttsPrefix', 'ttsRate', 'ttsVoice', 'chatAlign', 'alertAlign',
  'board', 'gamer',
];

// The events kept in each account's activity history.
const FEED_TYPES = new Set(['chat', 'gift', 'follow', 'share']);

const store = new UserStore(path.join(here, 'data'));
const contexts = new Map(); // account id -> that account's live connection, Spotify, and music state

const app = express();
// Behind a reverse proxy on this same computer, the real client address is in X-Forwarded-For.
// Trusting only loopback keeps login throttling per visitor, and ignores forged headers from others.
app.set('trust proxy', 'loopback');
app.use(express.json());

// ---- Pages ----

app.get('/login', (req, res) => {
  if (store.userForSession(sessionTokenFrom(req))) return res.redirect('/');
  res.sendFile(path.join(here, 'public', 'login.html'));
});

// The panel needs a logged-in account. Overlay files are public, but they only receive data
// over the WebSocket, which checks the overlay key.
app.get(['/', '/index.html'], (req, res, next) => (
  store.userForSession(sessionTokenFrom(req)) ? next() : res.redirect('/login')
));
app.use(express.static(path.join(here, 'public')));

// ---- Accounts ----

function setSession(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: PUBLIC_URL.startsWith('https://'),
    path: '/',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

// The first account to register takes over the settings and Spotify token saved before accounts existed.
function adoptLegacyFiles(user) {
  if (store.users.length !== 1) return;
  const dir = store.userDir(user.id);
  const legacy = [['panel-settings.json', 'settings.json'], ['.spotify.json', 'spotify.json'], ['.music.json', 'music.json']];
  for (const [from, to] of legacy) {
    const source = path.join(here, from);
    if (fs.existsSync(source)) fs.renameSync(source, path.join(dir, to));
  }
}

app.get('/api/session', (req, res) => {
  const user = store.userForSession(sessionTokenFrom(req));
  // publicUrl is the address Spotify sends people back to, so the panel can show it exactly.
  if (!user) return res.json({ authEnabled: true, panel: false, username: null, overlayKey: '', publicUrl: PUBLIC_URL });
  res.json({ authEnabled: true, panel: true, username: user.username, overlayKey: user.overlayKey, publicUrl: PUBLIC_URL });
});

app.post('/api/register', (req, res) => {
  if (tooManyAttempts(`register:${req.ip}`)) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' });
  }
  let user;
  try {
    user = store.createUser(req.body?.username, req.body?.password);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  adoptLegacyFiles(user);
  setSession(res, store.createSession(user.id));
  res.json({ ok: true });
});

app.post('/api/login', (req, res) => {
  if (tooManyAttempts(`login:${req.ip}`)) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' });
  }
  const user = store.verify(req.body?.username, req.body?.password);
  if (!user) return res.status(401).json({ error: 'Username atau password salah' });
  setSession(res, store.createSession(user.id));
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  store.deleteSession(sessionTokenFrom(req));
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

// ---- Per-account state ----

// The music choice for one account: whether requests are also added to the Spotify queue.
// Spotify and YouTube Music each have their own overlay, so both are sent and the overlay picks its own.
function readMusicSettings(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      autoQueue: saved.autoQueue === true,
      ytMode: saved.ytMode === 'extension' ? 'extension' : 'player',
      playOrder: saved.playOrder === 'shuffle' ? 'shuffle' : 'playlist',
    };
  } catch {
    return { autoQueue: false, ytMode: 'player', playOrder: 'playlist' };
  }
}

// The YouTube key an account uses: the one connected in the panel, or the one in .env as a fallback.
function youtubeKeyOf(ctx) {
  return ctx.youtubeKey || YOUTUBE_API_KEY;
}

function readYouTubeKey(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'youtube.json'), 'utf8')).key || '';
  } catch {
    return '';
  }
}

function saveYouTubeKey(ctx, key) {
  fs.writeFileSync(path.join(ctx.dir, 'youtube.json'), JSON.stringify({ key }));
}

// Only the start and end of a key are shown, so the panel never gets the whole key back.
function maskKey(key) {
  return key ? `${key.slice(0, 4)}…${key.slice(-4)}` : '';
}

function saveMusicSettings(ctx) {
  fs.writeFileSync(ctx.musicFile, JSON.stringify({ autoQueue: ctx.autoQueue, ytMode: ctx.ytMode, playOrder: ctx.playOrder }));
}

// source is 'spotify' or 'youtube'. Each overlay asks for one of them by its ?source= link.
function nowPlayingMessage(ctx, source) {
  const nowPlaying = source === 'youtube' ? ctx.youtube.nowPlaying()
    : ctx.spotify.status().nowPlaying;
  return { type: 'nowplaying', source, nowPlaying };
}

function broadcastNowPlaying(ctx, source) {
  const message = nowPlayingMessage(ctx, source);
  hub.broadcast(ctx.userId, message);
  removePlayedRequests(ctx, source, message.nowPlaying);
  trackLyrics(ctx, source, message.nowPlaying);
}

// The lyrics for the song playing in one source ('spotify' or 'youtube'). The overlay gets the lines once per song,
// and keeps its place from the progress in the nowplaying messages. key says which song the lines belong to.
function lyricsMessage(ctx, source) {
  const { key, lines } = ctx.lyrics[source];
  return { type: 'lyrics', source, key, lines };
}

// A new song asks LRCLIB once. Polls for the same song do nothing, so a missing lyric isn't retried every few seconds.
// A pick made by hand in the panel wins over the automatic search.
function trackLyrics(ctx, source, track) {
  const key = track?.key || '';
  if (!key || key === ctx.lyrics[source].key) return;
  ctx.lyrics[source] = { key, lines: null };
  hub.broadcast(ctx.userId, lyricsMessage(ctx, source));

  const finish = (lines) => {
    // The song may have changed while LRCLIB was answering. Then this answer is already out of date.
    if (ctx.lyrics[source].key !== key) return;
    ctx.lyrics[source].lines = lines;
    hub.broadcast(ctx.userId, lyricsMessage(ctx, source));
  };
  // Podcast episodes have no synced lyrics on LRCLIB, so they are not looked up.
  if (track.kind !== 'track') return finish([]);

  const override = ctx.lyricOverrides[key];
  // Spotify can help find a YouTube song, if the account is connected.
  const lookup = source !== 'spotify' && ctx.spotify.status().connected
    ? (t) => ctx.spotify.searchTrack(`${t.title} ${t.artist}`)
    : null;
  const work = override ? lyricsById(override.id) : lyricsFor(key, track, lookup);
  work.then(finish, (err) => {
    console.warn(`[lirik] ${err.message}`);
    finish([]);
  });
}

// Reads the saved lyric picks of one account. A missing or broken file means no picks.
function readLyricOverrides(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function saveLyricOverrides(ctx) {
  const tmp = `${ctx.lyricsFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(ctx.lyricOverrides, null, 2));
  fs.renameSync(tmp, ctx.lyricsFile);
}

// After a pick changes, the song playing now (if it is that song) gets its lyrics again.
function refreshLyrics(ctx, key) {
  for (const source of ['spotify', 'youtube']) {
    const track = nowPlayingMessage(ctx, source).nowPlaying;
    if (track?.key !== key || ctx.lyrics[source].key !== key) continue;
    ctx.lyrics[source] = { key: '', lines: null };
    trackLyrics(ctx, source, track);
  }
}

// When a new song starts, the requests for it leave the list. The same song playing on and on
// doesn't remove anything again, so a request for the song that is already playing waits for its next play.
// Each source remembers its own song, so Spotify and YouTube Music don't reset each other.
function removePlayedRequests(ctx, source, nowPlaying) {
  if (!nowPlaying?.playing) return;
  const key = nowPlaying.uri || `${nowPlaying.title}|${nowPlaying.artist}`;
  if (key === ctx.lastTrackKey[source]) return;
  ctx.lastTrackKey[source] = key;
  if (ctx.queue.removePlayed(nowPlaying).length > 0) broadcastQueue(ctx);
}

function broadcastQueue(ctx) {
  hub.broadcast(ctx.userId, { type: 'queue', items: ctx.queue.list() });
}

// A chat message like "!req judul lagu" or a YouTube link goes into the account's request list.
function handleChat(ctx, event) {
  const song = parseRequest(event.text);
  if (!song) return;
  // Blacklisted viewers and songs are ignored; they still show in the activity feed.
  if (ctx.library.isBlocked(event.user, song)) return;
  const uniqueId = event.user?.uniqueId || event.user?.nickname || '';
  const nickname = event.user?.nickname || 'Penonton';
  const { item } = ctx.queue.add({ uniqueId, nickname, song });
  if (!item) return;
  broadcastQueue(ctx);
  if (ctx.autoQueue) queueOnSpotify(ctx, item);
  findRequestVideo(ctx, item);
}

// Looks the request up on YouTube, so the player can play it. The result is saved on the request.
// A YouTube link is used as it is. A title is searched: with the YouTube key when one is connected, otherwise
// through the YouTube results page.
async function findRequestVideo(ctx, item) {
  // In extension mode the tab searches YT Music itself, so the YouTube lookup isn't needed.
  if (ctx.ytMode === 'extension') return;
  const note = (text) => {
    ctx.queue.update(item.id, { note: text });
    broadcastQueue(ctx);
  };
  const key = youtubeKeyOf(ctx);
  try {
    // Only text that looks like a YouTube link is read as one, so a title that happens to be 11 letters isn't.
    const linkId = /youtu\.?be|youtube\.com/i.test(item.song) ? parseVideoId(item.song) : null;
    if (linkId) {
      const info = await oembedInfo(linkId);
      if (info.status === 'blocked') return note('Video ini melarang diputar di luar YouTube');
      if (info.status !== 'ok') return note('Video tidak ketemu di YouTube');
      ctx.queue.update(item.id, { videoId: linkId, videoTitle: info.title, channel: info.channel });
      return broadcastQueue(ctx);
    }
    const video = await searchVideo(item.song, key);
    if (!video) return note('Lagu tidak ketemu di YouTube');
    ctx.queue.update(item.id, { videoId: video.videoId, videoTitle: video.title, channel: video.channel });
    broadcastQueue(ctx);
  } catch (err) {
    note(`Pencarian YouTube gagal: ${err.message}`);
  }
}

// Finds the requested song on Spotify and adds it to the queue. The outcome is saved on the request,
// so the panel can show whether it worked and why not.
async function queueOnSpotify(ctx, item) {
  const note = (text, extra = {}) => {
    ctx.queue.update(item.id, { note: text, ...extra });
    broadcastQueue(ctx);
  };
  if (!ctx.spotify.status().connected) return note('Spotify belum terhubung');
  try {
    const track = await ctx.spotify.searchTrack(item.song);
    if (!track) return note('Lagu tidak ditemukan di Spotify');
    await ctx.spotify.addToQueue(track.uri);
    note(`Masuk antrean Spotify: ${track.name} - ${track.artist}`, { sent: true, uri: track.uri });
  } catch (err) {
    note(err.message);
  }
}

// ---- Constant OBS links ----
// The link in OBS only names an overlay (?live=chat). What it looks like is kept here, as the query string
// the panel builds for it, so a change in the panel reaches OBS without a new link.
const LINK_ID_RE = /^[a-z]{2,20}(-[A-Za-z0-9_-]{1,40})?$/;
const LINK_MAX = 60;
const LINK_MAX_CHARS = 20000;

function cleanOverlayLinks(raw) {
  const entries = Object.entries(raw && typeof raw === 'object' ? raw : {})
    .filter(([id, query]) => LINK_ID_RE.test(id) && typeof query === 'string' && query.length <= LINK_MAX_CHARS);
  return new Map(entries.slice(0, LINK_MAX));
}

function readOverlayLinks(file) {
  try {
    return cleanOverlayLinks(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return new Map();
  }
}

// An empty version means the overlay doesn't exist (any more).
function linkVersion(query) {
  return query === undefined ? '' : crypto.createHash('sha1').update(query).digest('hex').slice(0, 12);
}

function overlayLinksMessage(ctx) {
  return {
    type: 'overlay-links',
    versions: Object.fromEntries([...ctx.links].map(([id, query]) => [id, linkVersion(query)])),
  };
}

function saveOverlayLinks(ctx, raw) {
  const next = cleanOverlayLinks(raw);
  const json = JSON.stringify(Object.fromEntries(next), null, 2);
  if (json === JSON.stringify(Object.fromEntries(ctx.links), null, 2)) return;
  const tmp = `${ctx.linksFile}.tmp`;
  fs.writeFileSync(tmp, json);
  fs.renameSync(tmp, ctx.linksFile);
  ctx.links = next;
  hub.broadcast(ctx.userId, overlayLinksMessage(ctx));
}

function contextFor(userId) {
  const existing = contexts.get(userId);
  if (existing) return existing;

  const dir = store.userDir(userId);
  const send = (message) => hub.broadcast(userId, message);
  const music = readMusicSettings(path.join(dir, 'music.json'));
  const ctx = {
    userId,
    dir,
    settingsFile: path.join(dir, 'settings.json'),
    linksFile: path.join(dir, 'overlaylinks.json'),
    links: readOverlayLinks(path.join(dir, 'overlaylinks.json')), // settings behind the constant OBS links: overlay id -> query string
    musicFile: path.join(dir, 'music.json'),
    autoQueue: music.autoQueue,
    ytMode: music.ytMode, // 'player' (YouTube player) or 'extension' (YT Music tab)
    playOrder: music.playOrder, // 'playlist' (in order) or 'shuffle'
    youtubeCommands: [], // extension mode: commands waiting for the YT Music tab
    lastTrackKey: {},
    // Per source: the song (key) the lyrics are for. lines is null while loading, [] when none exist.
    lyrics: { spotify: { key: '', lines: null }, youtube: { key: '', lines: null } },
    lyricsFile: path.join(dir, 'lyrics.json'),
    lyricOverrides: readLyricOverrides(path.join(dir, 'lyrics.json')), // song key -> { id } of the LRCLIB lyrics picked by hand
    soundFile: path.join(dir, 'soundboard.json'),
    soundDir: path.join(dir, 'soundboard'),
    soundboard: readSoundboard(path.join(dir, 'soundboard.json')), // the 10 slots: { name, file }
    npDir: path.join(dir, 'nowplaying'),
    npFile: path.join(dir, 'nowplaying.json'),
    npBg: readNowPlayingBg(path.join(dir, 'nowplaying.json')), // background of the custom song template: { file }
    overlayBgDir: path.join(dir, 'overlaybg'),
    overlayBgFile: path.join(dir, 'overlaybg.json'),
    overlayBg: readOverlayBg(path.join(dir, 'overlaybg.json')), // chat and running text backgrounds: { chat, running } file names
    gamerMediaDir: path.join(dir, 'gamermedia'), // animations and sounds for the gamer overlay's custom triggers
    overlaySndDir: path.join(dir, 'overlaysound'),
    overlaySndFile: path.join(dir, 'overlaysound.json'),
    overlaySnd: readOverlaySnd(path.join(dir, 'overlaysound.json')), // notification sounds for chat and alert: { chat, alert } file names
    youtubeKey: readYouTubeKey(dir), // connected in the panel; empty means use .env
    player: { current: null, history: [], cursor: null, bag: null }, // what the player page is playing, and its playlist position
    feed: new FeedBuffer(path.join(dir, 'feed.json')),
    queue: new RequestQueue(path.join(dir, 'queue.json')),
    library: new MusicLibrary(path.join(dir, 'library.json')),
  };
  // Top gifter and top tap for this live. Each new live starts from zero.
  ctx.board = new Leaderboard((message) => send(message));
  ctx.live = new LiveSession({
    onEvent: (event) => {
      if (FEED_TYPES.has(event.type)) ctx.feed.add(event);
      if (event.type === 'chat') handleChat(ctx, event);
      if (event.type === 'gift' || event.type === 'like') ctx.board.add(event);
      // Taps are only counted on the board. Sending each one would flood the overlays.
      if (event.type !== 'like') send(event);
    },
    onStatus: (status) => {
      if (status.state === 'connecting') ctx.board.reset();
      send({ type: 'status', ...status });
    },
  });
  ctx.spotify = new SpotifySession({
    redirectUri: `${PUBLIC_URL}/api/spotify/callback`,
    tokenFile: path.join(dir, 'spotify.json'),
    // Spotify's rate limit is shared by every account, so nobody watching means no requests.
    isWatched: () => hub.hasClients(userId),
    onChange: (message) => {
      send(message);
      broadcastNowPlaying(ctx, 'spotify');
    },
  });
  ctx.spotify.load();
  ctx.youtube = new YouTubeMusicBridge({
    onChange: () => {
      send({ type: 'youtube', ...ctx.youtube.status() });
      broadcastNowPlaying(ctx, 'youtube');
    },
  });
  ctx.youtube.start();

  contexts.set(userId, ctx);
  return ctx;
}

// Every /api route below this point needs an account, except the ones listed here.
const OPEN_API = new Set(['/api/session', '/api/login', '/api/register', '/api/logout']);
app.use('/api', (req, res, next) => {
  req.user = store.userForSession(sessionTokenFrom(req));
  const pathname = req.originalUrl.split('?')[0];
  if (OPEN_API.has(pathname)) return next();

  // The soundboard overlay in OBS plays the sound files with its overlay key instead of a login.
  // Only reading is allowed with an overlay key. Uploading and deleting still need the logged-in panel.
  if (req.method === 'GET' && (pathname.startsWith('/api/soundboard/file/') || pathname === '/api/nowplaying/bg' || pathname.startsWith('/api/overlay-bg/') || pathname.startsWith('/api/overlay-sound/')
    || pathname.startsWith('/api/gamer-media/') || pathname === '/api/gamer-config' || pathname === '/api/overlay-link')) {
    const user = store.byOverlayKey(req.query.key) || req.user;
    if (!user) return res.status(401).json({ error: 'Perlu kunci overlay' });
    req.ctx = contextFor(user.id);
    return next();
  }

  // The player page reports and asks for the next track with its overlay key instead of a login.
  if (['/api/ytmusic/report', '/api/ytmusic/command', '/api/player/ended', '/api/player/blocked'].includes(pathname)) {
    const user = store.byOverlayKey(req.query.key);
    if (!user) return res.status(401).json({ error: 'Perlu kunci overlay' });
    req.ctx = contextFor(user.id);
    return next();
  }

  if (!req.user) {
    if (pathname === '/api/spotify/callback') return res.redirect('/login');
    return res.status(401).json({ error: 'Perlu login' });
  }
  req.ctx = contextFor(req.user.id);
  next();
});

// ---- Connection status and TikTok ----

app.get('/api/status', (req, res) => {
  res.json(req.ctx.live.status());
});

app.post('/api/connect', async (req, res) => {
  const username = String(req.body?.username || '').trim().replace(/^@/, '');
  if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) {
    return res.status(400).json({ error: 'Username TikTok tidak valid' });
  }
  try {
    await req.ctx.live.start(username);
    res.json(req.ctx.live.status());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// ---- Daftar streamer: semua akun yang terdaftar, dan siapa yang sedang live ----

const TIKTOK_USERNAME = /^[A-Za-z0-9._]{2,24}$/;

// The TikTok username an account last typed in its panel, from its saved settings.
function savedTikTokUsername(userId) {
  try {
    const file = path.join(here, 'data', 'users', userId, 'settings.json');
    const name = String(JSON.parse(fs.readFileSync(file, 'utf8')).username || '').trim().replace(/^@/, '');
    return TIKTOK_USERNAME.test(name) ? name : '';
  } catch {
    return '';
  }
}

// Live means the account's panel is connected to a TikTok live right now.
// Accounts that haven't been loaded since the server started have no connection.
app.get('/api/streamers', (req, res) => {
  const list = store.users.map((user) => {
    const status = contexts.get(user.id)?.live.status();
    const live = status?.state === 'connected';
    return {
      name: user.username,
      tiktok: (live && status.username) || savedTikTokUsername(user.id),
      live,
      me: user.id === req.user.id,
    };
  });
  list.sort((a, b) => (b.live - a.live) || a.name.localeCompare(b.name));
  res.json({ streamers: list });
});

app.post('/api/disconnect', async (req, res) => {
  await req.ctx.live.stop();
  res.json(req.ctx.live.status());
});

app.post('/api/test/:kind', (req, res) => {
  const make = SAMPLES[req.params.kind];
  if (!make) return res.status(404).json({ error: 'Jenis tes tidak dikenal' });
  const sample = make();
  // A chat typed in the panel: the text, and optionally who sends it. Without them the sample is sent as is.
  if (req.params.kind === 'chat') {
    const text = String(req.body?.text ?? '').trim().slice(0, 300);
    const name = String(req.body?.name ?? '').trim().replace(/^@/, '').slice(0, 30);
    if (text) sample.text = text;
    if (name) sample.user = { uniqueId: name, nickname: name, avatar: '' };
  }
  if (FEED_TYPES.has(sample.type)) req.ctx.feed.add(sample);
  if (sample.type === 'chat') handleChat(req.ctx, sample);
  if (sample.type === 'gift' || sample.type === 'like') req.ctx.board.add(sample);
  if (sample.type !== 'like') hub.broadcast(req.user.id, sample);
  res.json({ ok: true });
});

// Starts both boards from zero, for the panel's reset button.
app.post('/api/board/reset', (req, res) => {
  req.ctx.board.reset();
  res.json({ ok: true });
});

// Shows sample rows on the overlays. The real scores are not changed, so this is safe during a live.
app.post('/api/board/sample', (req, res) => {
  for (const name of BOARDS) hub.broadcast(req.ctx.userId, { type: 'leaderboard', board: name, items: SAMPLE_BOARDS[name] });
  res.json({ ok: true });
});

// ---- Song requests ----

app.get('/api/queue', (req, res) => {
  res.json(req.ctx.queue.list());
});

// Played or skipped: the streamer removes the request from the list.
app.post('/api/queue/:id/done', (req, res) => {
  if (!req.ctx.queue.remove(req.params.id)) {
    return res.status(404).json({ error: 'Permintaan tidak ditemukan' });
  }
  broadcastQueue(req.ctx);
  res.json(req.ctx.queue.list());
});

app.post('/api/queue/clear', (req, res) => {
  req.ctx.queue.clear();
  broadcastQueue(req.ctx);
  res.json(req.ctx.queue.list());
});

// Plays the next request, then takes it off the list.
app.post('/api/queue/play-next', (req, res) => {
  if (!playerReady(req.ctx)) return res.status(409).json({ error: notConnectedMessage(req.ctx) });
  if (!nextRequest(req.ctx)) return res.status(404).json({ error: 'Tidak ada request yang bisa diputar' });
  if (!takeRequest(req.ctx)) return res.status(409).json({ error: NO_LINK });
  res.json(req.ctx.queue.list());
});

// ---- Playlists and blacklist (YT Music Studio) ----

// Runs a library change and answers with the whole library, so the panel shows what was saved.
// Errors become a message for the panel.
function libraryAction(req, res, change) {
  try {
    const result = change();
    if (result === null) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
    if (result === false) return res.status(404).json({ error: 'Data tidak ditemukan' });
    res.json(req.ctx.library.snapshot());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

app.get('/api/library', (req, res) => {
  res.json(req.ctx.library.snapshot());
});

app.post('/api/library/playlists', (req, res) => {
  libraryAction(req, res, () => req.ctx.library.createPlaylist(req.body?.name));
});

app.post('/api/library/playlists/:id/rename', (req, res) => {
  libraryAction(req, res, () => req.ctx.library.renamePlaylist(req.params.id, req.body?.name));
});

app.post('/api/library/playlists/:id/delete', (req, res) => {
  libraryAction(req, res, () => req.ctx.library.deletePlaylist(req.params.id));
});

// With a YouTube key, a link the player can't play is refused here, instead of failing later on air.
// If YouTube can't be asked, the song is still added.
app.post('/api/library/playlists/:id/songs', async (req, res) => {
  const videoId = parseVideoId(req.body?.link);
  const key = youtubeKeyOf(req.ctx);
  let body = req.body || {};
  let replaced = null;
  if (videoId && key) {
    const check = await checkEmbeddable(videoId, key).catch(() => 'ok');
    if (check === 'missing') return res.status(400).json({ error: 'Video tidak ditemukan. Cek link-nya.' });
    // A link the owner blocked is swapped for another upload of the same song that can be played.
    if (check === 'blocked') {
      const query = [body.title, body.artist].filter(Boolean).join(' ');
      const video = query ? await searchVideo(query, key).catch(() => null) : null;
      if (!video) {
        return res.status(400).json({ error: 'Video ini melarang diputar di luar YouTube, dan versi lain tidak ditemukan. Pakai link lain.' });
      }
      body = { ...body, link: video.videoId };
      replaced = { title: video.title, channel: video.channel };
    }
  }
  try {
    if (!req.ctx.library.addSong(req.params.id, body)) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  res.json({ ...req.ctx.library.snapshot(), replaced });
});

app.post('/api/library/playlists/:id/songs/:songId/delete', (req, res) => {
  libraryAction(req, res, () => req.ctx.library.removeSong(req.params.id, req.params.songId));
});

// ---- YouTube API (Settings) ----

app.get('/api/youtube/key', (req, res) => {
  const key = youtubeKeyOf(req.ctx);
  res.json({ connected: Boolean(key), source: req.ctx.youtubeKey ? 'panel' : key ? 'env' : '', masked: maskKey(key) });
});

// Connecting asks YouTube once, so a wrong key is refused here rather than failing later.
app.post('/api/youtube/key', async (req, res) => {
  const key = String(req.body?.key ?? '').trim();
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(key)) {
    return res.status(400).json({ error: 'Key YouTube tidak valid. Salin ulang dari Google Cloud Console.' });
  }
  try {
    await checkEmbeddable('dQw4w9WgXcQ', key);
  } catch (err) {
    return res.status(400).json({ error: `YouTube menolak key ini: ${err.message}` });
  }
  req.ctx.youtubeKey = key;
  saveYouTubeKey(req.ctx, key);
  res.json({ connected: true, source: 'panel', masked: maskKey(key) });
});

// Removes the key connected in the panel. A key in .env still applies, since that's the server's own setting.
app.post('/api/youtube/key/delete', (req, res) => {
  req.ctx.youtubeKey = '';
  fs.rmSync(path.join(req.ctx.dir, 'youtube.json'), { force: true });
  const key = youtubeKeyOf(req.ctx);
  res.json({ connected: Boolean(key), source: key ? 'env' : '', masked: maskKey(key) });
});

// Imports a YouTube playlist link into a playlist. Songs the owner blocked from playing outside YouTube are skipped.
const IMPORT_MAX = 200;
const IMPORT_REPLACE_MAX = 10;
// Reads a playlist for import. With a key, the YouTube API reads it (up to IMPORT_MAX songs). A Mix, an import
// without a key, and a playlist the API refuses are read from the watch page instead.
async function playlistItemsFor(listId, key) {
  if (key && !isMixId(listId)) {
    try {
      return await fetchPlaylistItems(listId, key, IMPORT_MAX);
    } catch (err) {
      const items = await fetchPlaylistPage(listId, IMPORT_MAX).catch(() => null);
      if (items) return items;
      throw err;
    }
  }
  return fetchPlaylistPage(listId, IMPORT_MAX);
}

app.post('/api/library/playlists/:id/import', async (req, res) => {
  const playlist = req.ctx.library.findPlaylist(req.params.id);
  if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
  const key = youtubeKeyOf(req.ctx);
  const listId = parsePlaylistId(req.body?.link);
  if (!listId) return res.status(400).json({ error: 'Link playlist atau Mix YouTube tidak valid. Link harus berisi list=…' });
  try {
    const items = await playlistItemsFor(listId, key);
    const ids = items.map((item) => item.videoId);
    const playable = key ? await fetchEmbeddableIds(ids, key) : await fetchEmbeddableIdsWithoutKey(ids);
    // Blocked songs get another upload of the same song, up to IMPORT_REPLACE_MAX, since each one costs a search.
    let replaced = 0;
    const songs = [];
    for (const item of items) {
      if (playable.has(item.videoId)) {
        songs.push({ title: item.title, artist: item.channel, videoId: item.videoId });
      } else if (replaced < IMPORT_REPLACE_MAX) {
        const video = await searchVideo(item.title, key).catch(() => null);
        if (video) {
          replaced += 1;
          songs.push({ title: item.title, artist: video.channel, videoId: video.videoId });
        }
      }
    }
    const added = req.ctx.library.addSongs(playlist.id, songs);
    res.json({ ...req.ctx.library.snapshot(), summary: { added, replaced, skipped: items.length - songs.length } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Puts one song from a playlist into the request list, so it can be played in order.
app.post('/api/library/playlists/:id/songs/:songId/queue', (req, res) => {
  const playlist = req.ctx.library.findPlaylist(req.params.id);
  const song = playlist?.songs.find((entry) => entry.id === req.params.songId);
  if (!song) return res.status(404).json({ error: 'Lagu tidak ditemukan' });
  req.ctx.queue.addFromPanel(requestFromSong(playlist, song));
  broadcastQueue(req.ctx);
  res.json(req.ctx.queue.list());
});

// "Tambah semua ke antrian": every song in the playlist, in its order.
app.post('/api/library/playlists/:id/queue', (req, res) => {
  const playlist = req.ctx.library.findPlaylist(req.params.id);
  if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
  for (const song of playlist.songs) {
    req.ctx.queue.addFromPanel(requestFromSong(playlist, song));
  }
  broadcastQueue(req.ctx);
  res.json(req.ctx.queue.list());
});

app.post('/api/library/blacklist', (req, res) => {
  libraryAction(req, res, () => req.ctx.library.addBlocked(req.body?.type, req.body?.value));
});

app.post('/api/library/blacklist/delete', (req, res) => {
  libraryAction(req, res, () => {
    req.ctx.library.removeBlocked(req.body?.type, String(req.body?.value ?? ''));
    return true;
  });
});

// A playlist song as a request: it keeps its YouTube video, so the player can play it.
function requestFromSong(playlist, song) {
  const label = song.artist ? `${song.title} - ${song.artist}` : song.title;
  return { nickname: playlist.name, song: label, videoId: song.videoId, videoTitle: song.title, channel: song.artist };
}

// Recent activity for this account. The panel asks for at most 60 at a time.
app.get('/api/feed', (req, res) => {
  res.json(req.ctx.feed.recent(req.query.limit));
});

app.post('/api/feed/clear', (req, res) => {
  req.ctx.feed.clear();
  res.json({ ok: true });
});

// ---- Spotify ----

app.get('/api/spotify/status', (req, res) => {
  res.json(req.ctx.spotify.status());
});

app.post('/api/spotify/config', async (req, res) => {
  try {
    await req.ctx.spotify.setClientId(String(req.body?.clientId || '').trim());
    res.json(req.ctx.spotify.status());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/spotify/login', (req, res) => {
  const fail = (message) => res.redirect(`/?spotify=error&message=${encodeURIComponent(message)}#/musik`);
  if (!req.ctx.spotify.clientId) return fail('Isi Client ID Spotify di panel dulu');
  res.redirect(req.ctx.spotify.loginUrl());
});

// Results land on the Musik page, where the Spotify card and its messages are.
app.get('/api/spotify/callback', async (req, res) => {
  if (req.query.error) {
    const message = req.query.error === 'access_denied'
      ? 'Login Spotify dibatalkan'
      : `Spotify menolak login: ${req.query.error}`;
    return res.redirect(`/?spotify=error&message=${encodeURIComponent(message)}#/musik`);
  }
  try {
    await req.ctx.spotify.finishLogin(String(req.query.code || ''), String(req.query.state || ''));
    res.redirect('/?spotify=connected#/musik');
  } catch (err) {
    res.redirect(`/?spotify=error&message=${encodeURIComponent(err.message)}#/musik`);
  }
});

app.post('/api/spotify/disconnect', async (req, res) => {
  await req.ctx.spotify.disconnect();
  res.json(req.ctx.spotify.status());
});

// ---- Music: Spotify and YouTube Music ----

app.get('/api/music/status', (req, res) => {
  const ctx = req.ctx;
  res.json({ autoQueue: ctx.autoQueue, ytMode: ctx.ytMode, playOrder: ctx.playOrder, spotify: ctx.spotify.status(), youtube: ctx.youtube.status() });
});

app.post('/api/music/autoqueue', (req, res) => {
  const ctx = req.ctx;
  ctx.autoQueue = req.body?.enabled === true;
  saveMusicSettings(ctx);
  res.json({ autoQueue: ctx.autoQueue });
});

// The player page (src=player) and the extension both report what plays. Only the source of the chosen mode counts,
// so the two never overwrite each other.
app.post('/api/ytmusic/report', (req, res) => {
  const fromPlayer = req.query.src === 'player';
  if (fromPlayer === (req.ctx.ytMode !== 'extension')) req.ctx.youtube.report(req.body || {});
  res.json({ ok: true });
});

// ---- YT Music playback: YouTube player or YT Music tab (extension) ----

// Player mode: the player page (overlay/player.html) plays YouTube videos, so a song needs a YouTube link.
// Extension mode: the Chrome extension opens YT Music, searches the title and artist, and plays the first result.
// In both modes the server decides what plays next: chat requests first, then the playlist the streamer last started.
const PLAYER_NOT_CONNECTED = 'Player YT Music belum terbuka. Buka link player di browser, lalu klik Mulai di halamannya.';
const EXTENSION_NOT_CONNECTED = 'Tab YT Music belum terhubung. Buka music.youtube.com dan pastikan extension aktif.';
const NO_LINK = 'Lagu ini belum punya link YouTube, jadi tidak bisa diputar di player.';
const PLAYER_HISTORY_MAX = 20;
const COMMAND_TTL_MS = 60000;

function playerReady(ctx) {
  return ctx.youtube.status().connected;
}

function notConnectedMessage(ctx) {
  return ctx.ytMode === 'extension' ? EXTENSION_NOT_CONNECTED : PLAYER_NOT_CONNECTED;
}

// Extension mode only: the command waits until the YT Music tab asks for it with its next report.
function queueCommand(ctx, command) {
  ctx.youtubeCommands = [...ctx.youtubeCommands, { ...command, at: Date.now() }].slice(-5);
}

// Sends a track to whichever place plays it. Returns false when this mode can't play the track.
function sendTrack(ctx, entry) {
  if (ctx.ytMode === 'extension') {
    const query = entry.query || [entry.title, entry.artist].filter(Boolean).join(' ');
    queueCommand(ctx, { type: 'play', query });
    return true;
  }
  if (!entry.videoId) return false;
  hub.broadcast(ctx.userId, { type: 'player', action: 'load', videoId: entry.videoId, title: entry.title, artist: entry.artist });
  return true;
}

function sendControl(ctx, action) {
  if (ctx.ytMode === 'extension') queueCommand(ctx, { type: action });
  else hub.broadcast(ctx.userId, { type: 'player', action });
}

// Starts a track and remembers it, so "Sebelumnya" can go back to it. Returns false when nothing was sent.
function playTrack(ctx, entry) {
  if (!sendTrack(ctx, entry)) return false;
  if (ctx.player.current) ctx.player.history = [...ctx.player.history, ctx.player.current].slice(-PLAYER_HISTORY_MAX);
  setCurrent(ctx, entry);
  return true;
}

function setCurrent(ctx, entry) {
  ctx.player.current = entry;
  // A playlist song moves the playlist position. A request leaves it where it was.
  if (entry.playlistId) ctx.player.cursor = { playlistId: entry.playlistId, index: entry.index };
}

// The request that plays next: the first one this mode can play.
function nextRequest(ctx) {
  return ctx.queue.list().find((item) => ctx.ytMode === 'extension' || item.videoId) ?? null;
}

function takeRequest(ctx) {
  const item = nextRequest(ctx);
  if (!item) return false;
  const track = { videoId: item.videoId, title: item.videoTitle || item.song, artist: item.channel || '', query: item.song };
  if (!playTrack(ctx, track)) return false;
  ctx.queue.remove(item.id);
  broadcastQueue(ctx);
  return true;
}

// Next track: a request if there is one, otherwise the next track for the play order.
function nextTrack(ctx) {
  if (nextRequest(ctx)) return takeRequest(ctx);
  const { cursor } = ctx.player;
  const playlist = cursor && ctx.library.findPlaylist(cursor.playlistId);
  // Shuffle keeps playing even with no playlist in use, or an empty one: it then picks from the whole library.
  if (ctx.playOrder === 'shuffle') return playRandom(ctx, playlist);
  if (!playlist) return false;
  const song = playlist.songs[cursor.index + 1];
  if (!song) return false;
  return playTrack(ctx, { ...songTrack(song), playlistId: playlist.id, index: cursor.index + 1 });
}

// The songs shuffle picks from: the playlist in use, or every song in the library when that playlist has none.
function shufflePool(ctx, playlist) {
  if (playlist?.songs.length) return playlist.songs.map((song) => ({ song, playlistId: playlist.id }));
  const seen = new Set();
  const pool = [];
  for (const pl of ctx.library.playlists) {
    for (const song of pl.songs) {
      if (seen.has(song.id)) continue;
      seen.add(song.id);
      pool.push({ song, playlistId: pl.id });
    }
  }
  return pool;
}

// Shuffle: every song in the pool plays once before any repeats. A new round starts when it's done.
function shuffleNext(ctx, playlist) {
  const pool = shufflePool(ctx, playlist);
  if (!pool.length) return null;
  const scope = playlist?.songs.length ? playlist.id : 'library';
  let bag = ctx.player.bag;
  if (!bag || bag.scope !== scope) bag = { scope, ids: [] };
  // Songs removed from the pool since the round started are left out.
  bag.ids = bag.ids.filter((id) => pool.some(({ song }) => song.id === id));
  if (!bag.ids.length) {
    const playing = ctx.player.current?.songId;
    bag.ids = pool.map(({ song }) => song.id).filter((id) => id !== playing);
    // A pool with a single song plays it again.
    if (!bag.ids.length) bag.ids = pool.map(({ song }) => song.id);
  }
  const [id] = bag.ids.splice(Math.floor(Math.random() * bag.ids.length), 1);
  ctx.player.bag = bag;
  return pool.find(({ song }) => song.id === id) ?? null;
}

function playRandom(ctx, playlist) {
  const pick = shuffleNext(ctx, playlist);
  if (!pick) return false;
  const index = ctx.library.findPlaylist(pick.playlistId).songs.findIndex((song) => song.id === pick.song.id);
  return playTrack(ctx, { ...songTrack(pick.song), playlistId: pick.playlistId, index });
}

// Starts a whole playlist: its first song, or a random one in shuffle order.
function startPlaylist(ctx, playlist) {
  if (ctx.playOrder === 'shuffle') return playRandom(ctx, playlist);
  const song = playlist.songs[0];
  if (!song) return false;
  return playTrack(ctx, { ...songTrack(song), playlistId: playlist.id, index: 0 });
}

function previousTrack(ctx) {
  const previous = ctx.player.history.at(-1);
  if (!previous || !sendTrack(ctx, previous)) return false;
  ctx.player.history = ctx.player.history.slice(0, -1);
  setCurrent(ctx, previous);
  return true;
}

function songTrack(song) {
  return { songId: song.id, videoId: song.videoId, title: song.title, artist: song.artist };
}

// The extension asks for the next command with every report. Each command is handed out once.
app.get('/api/ytmusic/command', (req, res) => {
  const now = Date.now();
  req.ctx.youtubeCommands = req.ctx.youtubeCommands.filter((entry) => now - entry.at < COMMAND_TTL_MS);
  const next = req.ctx.youtubeCommands.shift() ?? null;
  res.json({ command: next && { type: next.type, query: next.query } });
});

// Plays a playlist song now. Checks that the chosen player is connected first, so nothing changes when it isn't.
app.post('/api/player/play', (req, res) => {
  const playlist = req.ctx.library.findPlaylist(req.body?.playlistId);
  const index = playlist?.songs.findIndex((song) => song.id === req.body?.songId) ?? -1;
  if (index < 0) return res.status(404).json({ error: 'Lagu tidak ditemukan' });
  if (!playerReady(req.ctx)) return res.status(409).json({ error: notConnectedMessage(req.ctx) });
  if (!playTrack(req.ctx, { ...songTrack(playlist.songs[index]), playlistId: playlist.id, index })) {
    return res.status(409).json({ error: NO_LINK });
  }
  res.json({ ok: true });
});

app.post('/api/player/control', (req, res) => {
  const action = req.body?.action;
  if (!['toggle', 'next', 'prev'].includes(action)) return res.status(400).json({ error: 'Kontrol tidak dikenal' });
  if (!playerReady(req.ctx)) return res.status(409).json({ error: notConnectedMessage(req.ctx) });
  if (action === 'toggle') {
    sendControl(req.ctx, 'toggle');
    return res.json({ ok: true });
  }
  const moved = action === 'next' ? nextTrack(req.ctx) : previousTrack(req.ctx);
  if (!moved) return res.status(404).json({ error: action === 'next' ? 'Tidak ada lagu berikutnya' : 'Tidak ada lagu sebelumnya' });
  res.json({ ok: true });
});

// The player page calls this when a video ends, so the next one starts on its own.
app.post('/api/player/ended', (req, res) => {
  res.json({ ok: true, moved: nextTrack(req.ctx) });
});

// The player page calls this when a video can't be played here (blocked by its owner, age or region limits,
// or removed). The server tries other uploads of the same song: ten from one search, then, if all of those fail,
// ten more from a search for its lyrics video. Each one that fails is remembered, so none is tried twice.
// The playlist's link is updated to the upload being tried, so a song that worked once keeps working.
// Without a YouTube key the search reads the results page instead. When no upload is left, the player moves on.
const REPLACEMENT_SEARCHES = ['', ' lyrics'];

app.post('/api/player/blocked', async (req, res) => {
  const ctx = req.ctx;
  const entry = ctx.player.current;
  const key = youtubeKeyOf(ctx);
  if (entry && entry.videoId === req.body?.videoId) {
    const tried = new Set([...(entry.tried ?? []), entry.videoId]);
    let candidates = entry.candidates ?? [];
    let searches = entry.searches ?? 0;
    let next = candidates.find((video) => !tried.has(video.videoId));
    while (!next && searches < REPLACEMENT_SEARCHES.length) {
      const query = [entry.title, entry.artist].filter(Boolean).join(' ') + REPLACEMENT_SEARCHES[searches];
      searches += 1;
      const found = await searchVideos(query, key, 10).catch(() => []);
      candidates = [...candidates, ...found];
      next = candidates.find((video) => !tried.has(video.videoId));
    }
    if (next) {
      const replacement = { ...entry, videoId: next.videoId, tried: [...tried], candidates, searches };
      if (sendTrack(ctx, replacement)) {
        setCurrent(ctx, replacement);
        if (entry.songId) ctx.library.replaceVideo(entry.songId, next.videoId);
        return res.json({ ok: true, replaced: true });
      }
    }
  }
  res.json({ ok: true, replaced: false, moved: nextTrack(ctx) });
});

// Plays a whole playlist from the start, or a random song from it in shuffle order.
app.post('/api/player/start-playlist', (req, res) => {
  const playlist = req.ctx.library.findPlaylist(req.body?.playlistId);
  if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
  if (!playlist.songs.length && req.ctx.playOrder !== 'shuffle') {
    return res.status(400).json({ error: 'Playlist ini masih kosong' });
  }
  if (!playerReady(req.ctx)) return res.status(409).json({ error: notConnectedMessage(req.ctx) });
  if (!startPlaylist(req.ctx, playlist)) {
    return res.status(409).json({ error: 'Tidak ada lagu yang bisa diputar. Di mode player, lagu perlu link YouTube.' });
  }
  res.json({ ok: true });
});

app.post('/api/music/playorder', (req, res) => {
  const order = req.body?.order;
  if (!['playlist', 'shuffle'].includes(order)) return res.status(400).json({ error: 'Urutan tidak dikenal' });
  req.ctx.playOrder = order;
  req.ctx.player.bag = null;
  saveMusicSettings(req.ctx);
  res.json({ playOrder: order });
});

// Chooses how songs are played. The panel shows the choice; the extension only plays in extension mode.
app.post('/api/music/ytmode', (req, res) => {
  const mode = req.body?.mode;
  if (!['player', 'extension'].includes(mode)) return res.status(400).json({ error: 'Mode tidak dikenal' });
  req.ctx.ytMode = mode;
  saveMusicSettings(req.ctx);
  res.json({ ytMode: mode, playOrder: req.ctx.playOrder });
});

// ---- Panel settings (per account) ----

app.get('/api/settings', (req, res) => {
  try {
    res.json(JSON.parse(fs.readFileSync(req.ctx.settingsFile, 'utf8')));
  } catch {
    res.json({});
  }
});

app.post('/api/settings', (req, res) => {
  const next = {};
  for (const key of PANEL_SETTING_KEYS) {
    if (req.body?.[key] !== undefined) next[key] = req.body[key];
  }
  // Write to a temporary file first, so a crash mid-write can't leave a broken settings file.
  const tmp = `${req.ctx.settingsFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2));
  fs.renameSync(tmp, req.ctx.settingsFile);
  // The gamer overlay reads its alert animations and custom triggers from the server, so it is told to
  // read them again. That way changes reach OBS without copying the link again.
  if (next.gamer) hub.broadcast(req.user.id, { type: 'gamer-config' });
  if (req.body?.overlayLinks) saveOverlayLinks(req.ctx, req.body.overlayLinks);
  res.json({ ok: true });
});

// Read by an overlay with a constant link before it starts.
app.get('/api/overlay-link', (req, res) => {
  const query = req.ctx.links.get(String(req.query.id || ''));
  res.set('Cache-Control', 'no-store');
  res.json({ query: query ?? '', v: linkVersion(query) });
});

// ---- Lirik: cari dan pilih lirik per lagu ----

app.get('/api/lyrics/search', async (req, res) => {
  const query = String(req.query.q || '').trim().slice(0, 200);
  if (!query) return res.json({ results: [] });
  try {
    res.json({ results: await searchLyrics(query) });
  } catch {
    res.status(502).json({ error: 'Pencarian lirik gagal, coba lagi' });
  }
});

// id null removes the pick, so the song goes back to automatic lyrics.
app.post('/api/lyrics/override', (req, res) => {
  const key = String(req.body?.key || '').slice(0, 300);
  const id = req.body?.id ?? null;
  if (!key) return res.status(400).json({ error: 'Belum ada lagu yang diputar' });
  if (id === null) {
    delete req.ctx.lyricOverrides[key];
  } else if (Number.isInteger(Number(id)) && Number(id) > 0) {
    req.ctx.lyricOverrides[key] = { id: Number(id) };
  } else {
    return res.status(400).json({ error: 'Pilihan lirik tidak valid' });
  }
  saveLyricOverrides(req.ctx);
  refreshLyrics(req.ctx, key);
  res.json({ ok: true });
});

// ---- Soundboard: 10 slot, tiap slot berisi suara yang diunggah sendiri ----

const SOUND_SLOTS = 10;
const SOUND_MAX_BYTES = 5 * 1024 * 1024;
const SOUND_NAME_MAX = 40;

// The file's contents decide the type, not its Content-Type header, so only real audio is stored.
function soundKind(buf) {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') return 'wav';
  if (buf.length > 4 && buf.toString('ascii', 0, 4) === 'OggS') return 'ogg';
  if (buf.length > 3 && buf.toString('ascii', 0, 3) === 'ID3') return 'mp3';
  if (buf.length > 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return 'mp3';
  return '';
}

function readSoundboard(file) {
  const empty = () => Array.from({ length: SOUND_SLOTS }, () => ({ name: '', file: '' }));
  try {
    const slots = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(slots) && slots.length === SOUND_SLOTS ? slots : empty();
  } catch {
    return empty();
  }
}

function saveSoundboard(ctx) {
  const tmp = `${ctx.soundFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(ctx.soundboard, null, 2));
  fs.renameSync(tmp, ctx.soundFile);
}

function soundSlot(value) {
  const slot = Number(value);
  return Number.isInteger(slot) && slot >= 0 && slot < SOUND_SLOTS ? slot : -1;
}

app.get('/api/soundboard', (req, res) => {
  res.json({
    slots: req.ctx.soundboard.map((slot, index) => ({ slot: index, name: slot.name, hasFile: Boolean(slot.file) })),
  });
});

// The raw body is the file itself. The size limit is checked while it is read.
app.post('/api/soundboard/:slot/file', express.raw({ type: '*/*', limit: SOUND_MAX_BYTES }), (req, res) => {
  const ctx = req.ctx;
  const index = soundSlot(req.params.slot);
  if (index < 0) return res.status(400).json({ error: 'Slot tidak valid' });
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const kind = soundKind(body);
  if (!kind) return res.status(400).json({ error: 'File harus MP3, WAV, atau OGG' });

  fs.mkdirSync(ctx.soundDir, { recursive: true });
  const old = ctx.soundboard[index].file;
  const file = `${crypto.randomBytes(12).toString('hex')}.${kind}`;
  fs.writeFileSync(path.join(ctx.soundDir, file), body);
  if (old) fs.rm(path.join(ctx.soundDir, old), () => {});
  ctx.soundboard[index] = { name: ctx.soundboard[index].name || `Suara ${index + 1}`, file };
  saveSoundboard(ctx);
  res.json({ ok: true });
});

app.delete('/api/soundboard/:slot/file', (req, res) => {
  const ctx = req.ctx;
  const index = soundSlot(req.params.slot);
  if (index < 0) return res.status(400).json({ error: 'Slot tidak valid' });
  const old = ctx.soundboard[index].file;
  if (old) fs.rm(path.join(ctx.soundDir, old), () => {});
  ctx.soundboard[index] = { name: ctx.soundboard[index].name, file: '' };
  saveSoundboard(ctx);
  res.json({ ok: true });
});

app.post('/api/soundboard/:slot/name', (req, res) => {
  const ctx = req.ctx;
  const index = soundSlot(req.params.slot);
  if (index < 0) return res.status(400).json({ error: 'Slot tidak valid' });
  const name = String(req.body?.name ?? '').trim().slice(0, SOUND_NAME_MAX);
  ctx.soundboard[index] = { name, file: ctx.soundboard[index].file };
  saveSoundboard(ctx);
  res.json({ ok: true });
});

// Sends the sound to the soundboard overlay, which plays it. Volume is 0 to 1.
app.post('/api/soundboard/play', (req, res) => {
  const ctx = req.ctx;
  const index = soundSlot(req.body?.slot);
  if (index < 0) return res.status(400).json({ error: 'Slot tidak valid' });
  if (!ctx.soundboard[index].file) return res.status(400).json({ error: 'Slot ini belum ada suaranya' });
  const volume = Math.min(1, Math.max(0, Number.isFinite(Number(req.body?.volume)) ? Number(req.body.volume) : 1));
  hub.broadcast(ctx.userId, { type: 'sound', slot: index, volume });
  res.json({ ok: true });
});

app.post('/api/soundboard/stop', (req, res) => {
  hub.broadcast(req.ctx.userId, { type: 'sound-stop' });
  res.json({ ok: true });
});

// The overlay fetches the file with its key. Range requests work, so the browser can seek and play it.
app.get('/api/soundboard/file/:slot', (req, res) => {
  const ctx = req.ctx;
  const index = soundSlot(req.params.slot);
  const file = index >= 0 ? ctx.soundboard[index].file : '';
  if (!file) return res.status(404).json({ error: 'Suara tidak ditemukan' });
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(ctx.soundDir, file));
});

// ---- Template custom: background sendiri untuk overlay lagu ----

const NP_BG_MAX_BYTES = 3 * 1024 * 1024;
const NP_BG_EXT = { png: 'png', jpg: 'jpg', webp: 'webp', gif: 'gif' };

// Looks at the first bytes, the same as the soundboard, so only real images are kept.
function imageKind(buf) {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.length > 6 && buf.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  return '';
}

function readNowPlayingBg(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { file: typeof saved.bgFile === 'string' ? saved.bgFile : '' };
  } catch {
    return { file: '' };
  }
}

function saveNowPlayingBg(ctx) {
  const tmp = `${ctx.npFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ bgFile: ctx.npBg.file }, null, 2));
  fs.renameSync(tmp, ctx.npFile);
}

app.post('/api/nowplaying/bg', express.raw({ type: '*/*', limit: NP_BG_MAX_BYTES }), (req, res) => {
  const ctx = req.ctx;
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const kind = imageKind(body);
  if (!kind) return res.status(400).json({ error: 'Background harus PNG, JPG, atau WebP' });
  fs.mkdirSync(ctx.npDir, { recursive: true });
  const file = `${crypto.randomBytes(12).toString('hex')}.${NP_BG_EXT[kind]}`;
  fs.writeFileSync(path.join(ctx.npDir, file), body);
  if (ctx.npBg.file) fs.rm(path.join(ctx.npDir, ctx.npBg.file), () => {});
  ctx.npBg = { file };
  saveNowPlayingBg(ctx);
  res.json({ ok: true });
});

app.delete('/api/nowplaying/bg', (req, res) => {
  const ctx = req.ctx;
  if (ctx.npBg.file) fs.rm(path.join(ctx.npDir, ctx.npBg.file), () => {});
  ctx.npBg = { file: '' };
  saveNowPlayingBg(ctx);
  res.json({ ok: true });
});

// Read with the panel login or the overlay key. Revalidated each time, so a new upload shows at once.
app.get('/api/nowplaying/bg', (req, res) => {
  const ctx = req.ctx;
  if (!ctx.npBg.file) return res.status(404).json({ error: 'Belum ada background' });
  res.set('Cache-Control', 'no-cache');
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(ctx.npDir, ctx.npBg.file));
});

// ---- Gambar latar chat, alert, dan running text ----
// 'chat' dipakai chat dan alert (keduanya memakai gaya yang sama). 'running' dipakai semua overlay running text.
// 'gamer-<bagian>' dipakai satu bagian Gamer Studio (latar bar, bingkai kamera, gambar alert, dan lainnya).
const OVERLAY_BG_SLOTS = new Set(['chat', 'running', 'gamer-stats', 'gamer-cam', 'gamer-feed', 'gamer-alerts', 'gamer-xp', 'gamer-menu']);

function readOverlayBg(file) {
  const out = {};
  for (const slot of OVERLAY_BG_SLOTS) out[slot] = '';
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const slot of OVERLAY_BG_SLOTS) if (typeof saved[slot] === 'string') out[slot] = saved[slot];
  } catch { /* belum ada file */ }
  return out;
}

function saveOverlayBg(ctx) {
  const tmp = `${ctx.overlayBgFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(ctx.overlayBg, null, 2));
  fs.renameSync(tmp, ctx.overlayBgFile);
}

app.post('/api/overlay-bg/:slot', express.raw({ type: '*/*', limit: NP_BG_MAX_BYTES }), (req, res) => {
  const ctx = req.ctx;
  const slot = req.params.slot;
  if (!OVERLAY_BG_SLOTS.has(slot)) return res.status(404).json({ error: 'Overlay tidak dikenal' });
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const kind = imageKind(body);
  if (!kind) return res.status(400).json({ error: 'Gambar harus PNG, JPG, WebP, atau GIF' });
  fs.mkdirSync(ctx.overlayBgDir, { recursive: true });
  const file = `${crypto.randomBytes(12).toString('hex')}.${NP_BG_EXT[kind]}`;
  fs.writeFileSync(path.join(ctx.overlayBgDir, file), body);
  if (ctx.overlayBg[slot]) fs.rm(path.join(ctx.overlayBgDir, ctx.overlayBg[slot]), () => {});
  ctx.overlayBg[slot] = file;
  saveOverlayBg(ctx);
  res.json({ ok: true });
});

app.delete('/api/overlay-bg/:slot', (req, res) => {
  const ctx = req.ctx;
  const slot = req.params.slot;
  if (!OVERLAY_BG_SLOTS.has(slot)) return res.status(404).json({ error: 'Overlay tidak dikenal' });
  if (ctx.overlayBg[slot]) fs.rm(path.join(ctx.overlayBgDir, ctx.overlayBg[slot]), () => {});
  ctx.overlayBg[slot] = '';
  saveOverlayBg(ctx);
  res.json({ ok: true });
});

// Read with the panel login or the overlay key. Revalidated each time, so a new upload shows at once.
app.get('/api/overlay-bg/:slot', (req, res) => {
  const ctx = req.ctx;
  const file = OVERLAY_BG_SLOTS.has(req.params.slot) ? ctx.overlayBg[req.params.slot] : '';
  if (!file) return res.status(404).json({ error: 'Belum ada background' });
  res.set('Cache-Control', 'no-cache');
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(ctx.overlayBgDir, file));
});

// ---- Suara notifikasi chat dan alert (suara sendiri, MP3 / WAV / OGG, maks 1 MB) ----
const OVERLAY_SND_SLOTS = new Set(['chat', 'alert']);
const SND_MAX_BYTES = 1024 * 1024;
const SND_EXT = { mp3: 'mp3', wav: 'wav', ogg: 'ogg' };

function audioKind(buf) {
  if (buf.length > 3 && buf.toString('ascii', 0, 3) === 'ID3') return 'mp3';
  if (buf.length > 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return 'mp3';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') return 'wav';
  if (buf.length > 4 && buf.toString('ascii', 0, 4) === 'OggS') return 'ogg';
  return '';
}

function readOverlaySnd(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      chat: typeof saved.chat === 'string' ? saved.chat : '',
      alert: typeof saved.alert === 'string' ? saved.alert : '',
    };
  } catch {
    return { chat: '', alert: '' };
  }
}

function saveOverlaySnd(ctx) {
  const tmp = `${ctx.overlaySndFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(ctx.overlaySnd, null, 2));
  fs.renameSync(tmp, ctx.overlaySndFile);
}

app.post('/api/overlay-sound/:slot', express.raw({ type: '*/*', limit: SND_MAX_BYTES }), (req, res) => {
  const ctx = req.ctx;
  const slot = req.params.slot;
  if (!OVERLAY_SND_SLOTS.has(slot)) return res.status(404).json({ error: 'Overlay tidak dikenal' });
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const kind = audioKind(body);
  if (!kind) return res.status(400).json({ error: 'Suara harus MP3, WAV, atau OGG' });
  fs.mkdirSync(ctx.overlaySndDir, { recursive: true });
  const file = `${crypto.randomBytes(12).toString('hex')}.${SND_EXT[kind]}`;
  fs.writeFileSync(path.join(ctx.overlaySndDir, file), body);
  if (ctx.overlaySnd[slot]) fs.rm(path.join(ctx.overlaySndDir, ctx.overlaySnd[slot]), () => {});
  ctx.overlaySnd[slot] = file;
  saveOverlaySnd(ctx);
  res.json({ ok: true });
});

app.delete('/api/overlay-sound/:slot', (req, res) => {
  const ctx = req.ctx;
  const slot = req.params.slot;
  if (!OVERLAY_SND_SLOTS.has(slot)) return res.status(404).json({ error: 'Overlay tidak dikenal' });
  if (ctx.overlaySnd[slot]) fs.rm(path.join(ctx.overlaySndDir, ctx.overlaySnd[slot]), () => {});
  ctx.overlaySnd[slot] = '';
  saveOverlaySnd(ctx);
  res.json({ ok: true });
});

// Read with the panel login or the overlay key, so OBS can play the sound without a login.
app.get('/api/overlay-sound/:slot', (req, res) => {
  const ctx = req.ctx;
  const file = OVERLAY_SND_SLOTS.has(req.params.slot) ? ctx.overlaySnd[req.params.slot] : '';
  if (!file) return res.status(404).json({ error: 'Belum ada suara' });
  res.set('Cache-Control', 'no-cache');
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(ctx.overlaySndDir, file));
});

// ---- Gamer Studio: animasi alert dan trigger kustom ----
// Overlay membaca bagian ini dengan kunci overlay. Isinya dirapikan lagi di sini, jadi overlay tidak
// pernah menerima nilai yang aneh dari file pengaturan.
app.get('/api/gamer-config', (req, res) => {
  let gamer = {};
  try {
    gamer = JSON.parse(fs.readFileSync(req.ctx.settingsFile, 'utf8')).gamer || {};
  } catch { /* belum ada pengaturan */ }
  res.set('Cache-Control', 'no-store');
  res.json({ fx: normalizeAlertFx(gamer.fx), triggers: normalizeTriggers(gamer.triggers) });
});

// Gambar, video, atau suara untuk trigger kustom. Jenisnya dilihat dari isi file, bukan dari namanya.
const GAMER_MEDIA_MAX_BYTES = 15 * 1024 * 1024;
function gamerMediaKind(buf) {
  const image = imageKind(buf);
  if (image) return NP_BG_EXT[image];
  if (buf.length > 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
  if (buf.length > 12 && buf.toString('ascii', 4, 8) === 'ftyp') return 'mp4';
  return audioKind(buf);
}

app.post('/api/gamer-media', express.raw({ type: '*/*', limit: GAMER_MEDIA_MAX_BYTES }), (req, res) => {
  const ctx = req.ctx;
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const ext = gamerMediaKind(body);
  if (!ext) return res.status(400).json({ error: 'File harus gambar (PNG, JPG, WebP, GIF), video (WebM, MP4), atau suara (MP3, WAV, OGG)' });
  fs.mkdirSync(ctx.gamerMediaDir, { recursive: true });
  // Batas jumlah file, supaya satu akun tidak mengisi disk tanpa batas.
  const count = fs.readdirSync(ctx.gamerMediaDir).length;
  if (count >= GAMER_TRIGGER_MAX * 2 + 8) return res.status(400).json({ error: 'Terlalu banyak file. Hapus trigger yang tidak dipakai dulu.' });
  const file = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(ctx.gamerMediaDir, file), body);
  res.json({ ok: true, file });
});

app.delete('/api/gamer-media/:file', (req, res) => {
  const file = req.params.file;
  if (!GAMER_MEDIA_RE.test(file)) return res.status(400).json({ error: 'Nama file tidak valid' });
  fs.rm(path.join(req.ctx.gamerMediaDir, file), () => {});
  res.json({ ok: true });
});

app.get('/api/gamer-media/:file', (req, res) => {
  const file = req.params.file;
  if (!GAMER_MEDIA_RE.test(file)) return res.status(404).json({ error: 'File tidak ada' });
  const full = path.join(req.ctx.gamerMediaDir, file);
  if (!fs.existsSync(full)) return res.status(404).json({ error: 'File tidak ada' });
  res.set('Cache-Control', 'private, max-age=86400');
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(full);
});

// Tes dari panel: naik level, atau satu trigger kustom (dengan data contoh).
app.post('/api/gamer-test/:kind', (req, res) => {
  const kind = req.params.kind;
  if (kind === 'level') hub.broadcast(req.user.id, { type: 'gamer-test', kind: 'level' });
  else if (kind === 'trigger' && /^[a-z0-9]{4,16}$/.test(String(req.query.id || ''))) {
    hub.broadcast(req.user.id, { type: 'gamer-test', kind: 'trigger', id: String(req.query.id) });
  } else return res.status(400).json({ error: 'Tes tidak dikenal' });
  res.json({ ok: true });
});

// ---- Live channel ----

// An overlay key identifies the account for OBS. A logged-in panel identifies it by cookie.
const server = http.createServer(app);
const hub = createHub(server, {
  resolveUser: (req) => {
    const key = new URL(req.url || '/', 'http://localhost').searchParams.get('key');
    const user = store.byOverlayKey(key) || store.userForSession(sessionTokenFrom(req));
    if (!user) return null;
    contextFor(user.id);
    return user.id;
  },
  // The overlay shows the current song right away instead of waiting for the next change.
  snapshotFor: (userId) => {
    const ctx = contextFor(userId);
    return [
      { type: 'status', ...ctx.live.status() },
      overlayLinksMessage(ctx),
      nowPlayingMessage(ctx, 'spotify'),
      nowPlayingMessage(ctx, 'youtube'),
      lyricsMessage(ctx, 'spotify'),
      lyricsMessage(ctx, 'youtube'),
      // Empty boards are not sent, so a preview's sample rows aren't replaced by an empty board.
      ...BOARDS.map((name) => contextFor(userId).board.message(name)).filter((m) => m.items.length),
    ];
  },
});

server.listen(PORT, HOST, () => {
  console.log(`Listening     : ${HOST}:${PORT}`);
  console.log(`Panel kontrol : ${PUBLIC_URL}`);
  console.log(`Daftar / masuk: ${PUBLIC_URL}/login`);
  console.log(`Callback Spotify: ${PUBLIC_URL}/api/spotify/callback`);
  if (!process.env.PUBLIC_URL && HOST !== '127.0.0.1') {
    console.warn('PERINGATAN: PUBLIC_URL belum diisi, jadi login Spotify akan kembali ke 127.0.0.1 dan gagal.');
  }
});

async function shutdown() {
  for (const ctx of contexts.values()) {
    ctx.spotify.stop();
    ctx.youtube.stop();
    ctx.feed.flush();
    await ctx.live.stop();
  }
  hub.close();
  server.close(() => process.exit(0));
  server.closeAllConnections();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
