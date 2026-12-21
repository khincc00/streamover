// YouTube helpers for the built-in player. Playlist songs use links the streamer pastes. Chat requests are found
// with a search: with a YouTube Data API key (YOUTUBE_API_KEY or Settings) the official API is used; without one,
// the results page is read the way AI-VTuber v2 does it, and each video is checked with oEmbed.

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// Returns the video ID from a YouTube link (youtu.be, watch, shorts, embed, music.youtube.com) or a bare ID,
// or null when the text doesn't contain one.
export function parseVideoId(input) {
  const text = String(input ?? '').trim();
  if (VIDEO_ID.test(text)) return text;
  let url;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.slice(1).split('/')[0];
    return VIDEO_ID.test(id) ? id : null;
  }
  if (!['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) return null;
  const fromQuery = url.searchParams.get('v');
  if (VIDEO_ID.test(fromQuery ?? '')) return fromQuery;
  const match = /^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/.exec(url.pathname);
  return match ? match[1] : null;
}

// The country the stream is played from. Videos blocked there won't play. Indonesia unless YOUTUBE_REGION is set.
function region() {
  return (process.env.YOUTUBE_REGION || 'ID').toUpperCase();
}

// Whether a video (as videos.list returns it, with status and contentDetails) can play in the player here:
// the owner allows embedding, it isn't age-restricted (those never play embedded), and it isn't blocked in the region.
function canPlay(video) {
  if (!video.status?.embeddable) return false;
  if (video.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted') return false;
  const limits = video.contentDetails?.regionRestriction;
  if (limits?.blocked?.includes(region())) return false;
  if (limits?.allowed && !limits.allowed.includes(region())) return false;
  return true;
}

// Status and restrictions for these videos, 50 per call (1 quota unit each).
async function videoDetails(ids, apiKey) {
  const videos = [];
  for (let start = 0; start < ids.length; start += 50) {
    const params = new URLSearchParams({ part: 'status,contentDetails', id: ids.slice(start, start + 50).join(','), key: apiKey });
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `YouTube menolak cek video (HTTP ${res.status})`);
    videos.push(...(data.items ?? []));
  }
  return videos;
}

// Versions that aren't the song as recorded. They go after the originals, unless the search asks for one.
const VARIANT = /slowed|reverb|sped ?up|nightcore|8d|karaoke|cover|remix|drum|transcription|instrumental|1 hour|loop|reaction/i;

function originalsFirst(videos, query) {
  if (VARIANT.test(query)) return videos;
  return [...videos].sort((a, b) => Number(VARIANT.test(a.title)) - Number(VARIANT.test(b.title)));
}

// Headers the results page and oEmbed expect (the same as AI-VTuber v2 sends). The consent cookie skips YouTube's prompt.
const PAGE_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
  Cookie: 'CONSENT=YES+1; SOCS=CAI',
};
// Without a key, live streams and songs longer than this are not picked.
const MAX_PAGE_SECONDS = 10 * 60;

// "3:45" -> 225, "1:02:03" -> 3723. Null when the text isn't a duration.
function parseDuration(text) {
  const parts = String(text).trim().split(/[:.]/);
  if (!parts.every((part) => /^\d+$/.test(part))) return null;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

// A string taken from the results page's JSON, with its escapes (such as &) decoded.
function unescapeJson(text) {
  try {
    return JSON.parse(`"${text}"`);
  } catch {
    return text;
  }
}

// Normal videos (not live, at most 10 minutes) on a YouTube results page, in order. Each videoRenderer is read
// on its own, because the order of the fields inside it changes between YouTube versions.
export function parseResultsPage(html, max = 6) {
  const starts = [...html.matchAll(/"videoRenderer":\{/g)].map((match) => match.index);
  const out = [];
  for (let n = 0; n < starts.length && out.length < max; n += 1) {
    const end = n + 1 < starts.length ? starts[n + 1] : html.length;
    const block = html.slice(starts[n], Math.min(end, starts[n] + 30000));
    const id = /"videoId":"([A-Za-z0-9_-]{11})"/.exec(block);
    const title = /"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/.exec(block);
    if (!id || !title) continue;
    const lengthAt = block.indexOf('"lengthText"');
    if (lengthAt < 0) continue; // a live stream or premiere
    const shown = /"simpleText":"([0-9:.]+)"/.exec(block.slice(lengthAt));
    const seconds = shown ? parseDuration(shown[1]) : null;
    if (seconds === null || seconds > MAX_PAGE_SECONDS) continue;
    const channel = /"ownerText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/.exec(block);
    out.push({ videoId: id[1], title: unescapeJson(title[1]), channel: channel ? unescapeJson(channel[1]) : '' });
  }
  return out;
}

// The results page for a search. YouTube sometimes serves a page without normal results, so it is asked again.
async function resultsPage(query, max) {
  for (const hl of ['id', 'en', 'id']) {
    const params = new URLSearchParams({ search_query: query, hl });
    const res = await fetch(`https://www.youtube.com/results?${params}`, { headers: PAGE_HEADERS });
    if (!res.ok) throw new Error(`YouTube menolak pencarian (HTTP ${res.status})`);
    const found = parseResultsPage(await res.text(), max);
    if (found.length) return found;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return [];
}

// What oEmbed says about a video without a key: 'ok' (with its title and channel) when it can be embedded,
// 'blocked' when the owner doesn't allow it outside YouTube (401 or 403), otherwise 'missing'.
export async function oembedInfo(videoId) {
  const params = new URLSearchParams({ format: 'json', url: `https://www.youtube.com/watch?v=${videoId}` });
  const res = await fetch(`https://www.youtube.com/oembed?${params}`, { headers: PAGE_HEADERS });
  if (res.status === 401 || res.status === 403) return { status: 'blocked' };
  if (!res.ok) return { status: 'missing' };
  const data = await res.json().catch(() => ({}));
  return { status: 'ok', title: data.title ?? '', channel: data.author_name ?? '' };
}

// Search without a key: the results page, then only the videos oEmbed says can be embedded.
async function searchWithoutKey(query, max) {
  const found = await resultsPage(query, max);
  const checks = await Promise.all(found.map((video) => oembedInfo(video.videoId).catch(() => ({ status: 'missing' }))));
  return originalsFirst(found.filter((video, n) => checks[n].status === 'ok'), query);
}

// Finds videos for a song that can play here, best match first. Each is { videoId, title, channel }.
// max is how many search results are looked at; fewer may come back once unplayable ones are left out.
// With no key, the results page is read instead. With a key, a refused call (a wrong key or a used-up quota)
// throws, so the caller can show why.
export async function searchVideos(query, apiKey, max = 5) {
  if (!apiKey) return searchWithoutKey(query, max);
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: String(max),
    q: query,
    videoEmbeddable: 'true',
    key: apiKey,
  });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `YouTube menolak pencarian (HTTP ${res.status})`);
  const found = (data.items ?? [])
    .filter((item) => item.id?.videoId)
    .map((item) => ({ videoId: item.id.videoId, title: item.snippet?.title ?? query, channel: item.snippet?.channelTitle ?? '' }));
  // The search filter only knows about embedding; age and region limits need the videos' own details.
  const playable = new Set((await videoDetails(found.map((video) => video.videoId), apiKey)).filter(canPlay).map((video) => video.id));
  return originalsFirst(found.filter((video) => playable.has(video.videoId)), query);
}

// The best playable video for a request, or null when nothing matched.
export async function searchVideo(query, apiKey) {
  const [video] = await searchVideos(query, apiKey, 5);
  return video ?? null;
}

// Whether a video can be played in the player here. Returns 'ok', 'blocked' (embedding off, age-restricted, or
// blocked in the region), or 'missing' (the video doesn't exist). Throws if YouTube refuses the call.
export async function checkEmbeddable(videoId, apiKey) {
  const [video] = await videoDetails([videoId], apiKey);
  if (!video) return 'missing';
  return canPlay(video) ? 'ok' : 'blocked';
}

// The playlist ID from a YouTube or YouTube Music link (playlist, watch, youtu.be, or a Mix), or a bare playlist ID.
// Returns null when there isn't one.
export function parsePlaylistId(input) {
  const text = String(input ?? '').trim();
  if (/^(PL|UU|LL|FL|OL|RD)[A-Za-z0-9_-]{10,}$/.test(text)) return text;
  let url;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '');
  if (!['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'].includes(host)) return null;
  const list = url.searchParams.get('list');
  return list && /^[A-Za-z0-9_-]{10,}$/.test(list) ? list : null;
}

// A Mix is made by YouTube for each viewer (its ID starts with RD). The YouTube API can't read it,
// so it is always read from the watch page.
export function isMixId(listId) {
  return /^RD/.test(listId);
}

// Finds every object stored under one of these keys, anywhere in the page data.
function collect(node, keys, out = []) {
  if (!node || typeof node !== 'object') return out;
  for (const [key, value] of Object.entries(node)) {
    if (keys.includes(key)) out.push(value);
    else collect(value, keys, out);
  }
  return out;
}

const textOf = (field) => field?.simpleText ?? field?.runs?.map((run) => run.text).join('') ?? '';

// Reads a playlist or Mix without a key, from the list beside the video on the watch page. That list holds
// the first 100 or so videos of a playlist, and about 25 of a Mix. Videos that can't be played are left out.
export async function fetchPlaylistPage(listId, max) {
  const params = new URLSearchParams({ list: listId, hl: 'id' });
  // A Mix made from one video has that video's ID after RD; starting from it keeps the Mix the same.
  const seed = /^RD([A-Za-z0-9_-]{11})$/.exec(listId);
  if (seed) params.set('v', seed[1]);
  const res = await fetch(`https://www.youtube.com/watch?${params}`, { headers: PAGE_HEADERS });
  if (!res.ok) throw new Error(`YouTube menolak membuka playlist (HTTP ${res.status})`);
  const html = await res.text();
  const match = /var ytInitialData = (\{.*?\});<\/script>/s.exec(html);
  let data = null;
  try {
    data = match ? JSON.parse(match[1]) : null;
  } catch {
    data = null;
  }
  const items = [];
  const seen = new Set();
  for (const video of collect(data, ['playlistPanelVideoRenderer'])) {
    const videoId = video.videoId;
    if (!VIDEO_ID.test(videoId ?? '') || seen.has(videoId) || video.unplayableText) continue;
    seen.add(videoId);
    items.push({ videoId, title: textOf(video.title), channel: textOf(video.shortBylineText) });
    if (items.length >= max) break;
  }
  if (!items.length) {
    throw new Error('Playlist tidak ditemukan atau kosong. Pastikan playlist-nya publik atau tidak dibatasi, dan link-nya benar.');
  }
  return items;
}

// The IDs, out of these, that oEmbed says can be embedded. Used without a key, 8 checks at a time.
export async function fetchEmbeddableIdsWithoutKey(ids) {
  const playable = new Set();
  for (let start = 0; start < ids.length; start += 8) {
    const batch = ids.slice(start, start + 8);
    const checks = await Promise.all(batch.map((id) => oembedInfo(id).catch(() => ({ status: 'missing' }))));
    batch.forEach((id, n) => {
      if (checks[n].status === 'ok') playable.add(id);
    });
  }
  return playable;
}

// Reads the videos of a YouTube playlist, up to max. Deleted and private videos are left out.
export async function fetchPlaylistItems(listId, apiKey, max) {
  const items = [];
  let pageToken = '';
  do {
    const params = new URLSearchParams({ part: 'snippet,contentDetails', playlistId: listId, maxResults: '50', key: apiKey });
    if (pageToken) params.set('pageToken', pageToken);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // YouTube answers a playlist it can't open with one of these reasons; the message says what to check.
      const reason = data?.error?.errors?.[0]?.reason;
      if (reason === 'playlistNotFound' || reason === 'invalidValue' || res.status === 404) {
        throw new Error('Playlist tidak ditemukan atau tidak bisa dibuka. Pastikan playlist-nya publik dan link-nya benar.');
      }
      throw new Error(data?.error?.message || `YouTube menolak import (HTTP ${res.status})`);
    }
    for (const item of data.items ?? []) {
      const videoId = item.contentDetails?.videoId;
      const title = item.snippet?.title ?? '';
      if (!videoId || title === 'Deleted video' || title === 'Private video') continue;
      items.push({ videoId, title, channel: item.snippet?.videoOwnerChannelTitle ?? item.snippet?.channelTitle ?? '' });
      if (items.length >= max) return items;
    }
    pageToken = data.nextPageToken ?? '';
  } while (pageToken);
  return items;
}

// The IDs, out of these, that can be played in the player here.
export async function fetchEmbeddableIds(ids, apiKey) {
  return new Set((await videoDetails(ids, apiKey)).filter(canPlay).map((video) => video.id));
}
