import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const playlistUrls = process.argv.slice(2);
if (playlistUrls.length === 0) {
  console.error('Usage: node scripts/scrape-youtube-playlists.mjs <playlist URL> [...]');
  process.exit(1);
}

const headers = {
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'PREF=hl=en&gl=US',
};
let watchPageRateLimited = false;

async function getPage(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

function readPageData(html, variableName) {
  const marker = `var ${variableName} = `;
  const start = html.indexOf(marker);
  if (start < 0) throw new Error(`YouTube did not provide ${variableName}`);
  const end = html.indexOf(';</script>', start);
  if (end < 0) throw new Error(`Incomplete ${variableName}`);
  return JSON.parse(html.slice(start + marker.length, end));
}

function readYouTubeConfig(html) {
  const marker = 'ytcfg.set({';
  const start = html.indexOf(marker);
  if (start < 0) throw new Error('Missing YouTube configuration');
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (let index = start + marker.length - 1; index < html.length; index++) {
    const character = html[index];
    if (escaped) { escaped = false; continue; }
    if (character === '\\' && quoted) { escaped = true; continue; }
    if (character === '"') { quoted = !quoted; continue; }
    if (quoted) continue;
    if (character === '{') depth++;
    if (character === '}' && --depth === 0) return JSON.parse(html.slice(start + marker.length - 1, index + 1));
  }
  throw new Error('Incomplete YouTube configuration');
}

function findVideoCards(value, cards = []) {
  if (!value || typeof value !== 'object') return cards;
  if (value.lockupViewModel?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
    const card = value.lockupViewModel;
    cards.push({
      videoId: card.contentId,
      title: card.metadata?.lockupMetadataViewModel?.title?.content,
      thumbnail: card.contentImage?.thumbnailViewModel?.image?.sources?.at(-1)?.url?.split('?')[0],
      durationText: card.contentImage?.thumbnailViewModel?.overlays?.[0]
        ?.thumbnailBottomOverlayViewModel?.badges?.[0]?.thumbnailBadgeViewModel?.text,
    });
  }
  if (value.playlistVideoRenderer?.videoId) {
    const card = value.playlistVideoRenderer;
    cards.push({
      videoId: card.videoId,
      title: card.title?.runs?.[0]?.text,
      thumbnail: card.thumbnail?.thumbnails?.at(-1)?.url?.split('?')[0],
      durationText: card.lengthText?.simpleText,
    });
  }
  for (const child of Object.values(value)) findVideoCards(child, cards);
  return cards;
}

async function getLesson(card, order, config) {
  const videoId = card.videoId;
  let video;
  try {
    if (!watchPageRateLimited) {
      const html = await getPage(`https://www.youtube.com/watch?v=${videoId}&hl=en&gl=US`);
      video = readPageData(html, 'ytInitialPlayerResponse').videoDetails;
    }
  } catch (error) {
    if (!String(error.message).includes('HTTP 429')) throw error;
    watchPageRateLimited = true;
  }
  if (!video) {
    try {
      const response = await fetch(`https://www.youtube.com/youtubei/v1/player?key=${config.INNERTUBE_API_KEY}`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: config.INNERTUBE_CONTEXT, videoId }),
        signal: AbortSignal.timeout(30000),
      });
      if (response.ok) video = (await response.json()).videoDetails;
    } catch { /* Playlist metadata is still available below. */ }
  }
  if (!video) {
    const parts = card.durationText?.split(':').map(Number);
    const duration = parts?.reduce((total, part) => total * 60 + part, 0);
    if (!card.title || !card.thumbnail?.startsWith(`https://i.ytimg.com/vi/${videoId}/`)
      || !Number.isInteger(duration) || duration < 1) throw new Error(`Missing accessible video metadata: ${videoId}`);
    return {
      order, title: card.title, video_id: videoId,
      video_url: `https://www.youtube.com/watch?v=${videoId}`,
      description: null, duration, thumbnail: card.thumbnail,
    };
  }
  const duration = Number(video?.lengthSeconds);
  if (video?.videoId !== videoId || !video.title || !Number.isInteger(duration) || duration < 1
    || typeof video.shortDescription !== 'string') {
    throw new Error(`Missing video metadata: ${videoId}`);
  }
  const thumbnail = video.thumbnail?.thumbnails?.at(-1)?.url?.split('?')[0];
  if (!thumbnail?.startsWith(`https://i.ytimg.com/vi/${videoId}/`)) {
    throw new Error(`Missing thumbnail: ${videoId}`);
  }
  return {
    order,
    title: video.title,
    video_id: videoId,
    video_url: `https://www.youtube.com/watch?v=${videoId}`,
    description: video.shortDescription,
    duration,
    thumbnail,
  };
}

function findContinuation(value) {
  if (!value || typeof value !== 'object') return null;
  if (value.continuationItemViewModel?.continuationCommand?.innertubeCommand?.continuationCommand?.token) {
    return value.continuationItemViewModel.continuationCommand.innertubeCommand.continuationCommand.token;
  }
  if (value.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token) {
    return value.continuationItemRenderer.continuationEndpoint.continuationCommand.token;
  }
  for (const child of Object.values(value)) {
    const token = findContinuation(child);
    if (token) return token;
  }
  return null;
}

function categoryFor(title) {
  if (/macram/i.test(title)) return ['macrame', 'Macrame'];
  if (/رسم|paint|draw/i.test(title)) return ['painting', 'Painting'];
  if (/soap/i.test(title)) return ['soap-making', 'Soap Making'];
  if (/potter|throw a pot/i.test(title)) return ['pottery', 'Pottery'];
  if (/ريزن|resin/i.test(title)) return ['resin-art', 'Resin Art'];
  if (/crochet/i.test(title)) return ['crochet', 'Crochet'];
  if (/bracelet|jewelry/i.test(title)) return ['jewelry-making', 'Jewelry Making'];
  if (/flower arrang/i.test(title)) return ['flower-arranging', 'Flower Arranging'];
  if (/candle/i.test(title)) return ['candle-making', 'Candle Making'];
  return ['crafts', 'Crafts'];
}

const seenPlaylists = new Set();
for (const playlistUrl of playlistUrls) {
  const playlistId = new URL(playlistUrl).searchParams.get('list');
  if (!playlistId || !/^[A-Za-z0-9_-]+$/.test(playlistId)) {
    throw new Error(`Invalid playlist URL: ${playlistUrl}`);
  }
  if (seenPlaylists.has(playlistId)) continue;
  seenPlaylists.add(playlistId);

  const html = await getPage(`https://www.youtube.com/playlist?list=${playlistId}&hl=en&gl=US`);
  const page = readPageData(html, 'ytInitialData');
  const title = page.metadata?.playlistMetadataRenderer?.title;
  const description = page.metadata?.playlistMetadataRenderer?.description ?? '';
  const expectedCount = Number(page.sidebar?.playlistSidebarRenderer?.items?.[0]
    ?.playlistSidebarPrimaryInfoRenderer?.stats?.[0]?.runs?.[0]?.text?.replaceAll(',', ''));
  if (!title) throw new Error(`Missing playlist title: ${playlistId}`);
  const owner = page.sidebar?.playlistSidebarRenderer?.items?.[1]
    ?.playlistSidebarSecondaryInfoRenderer?.videoOwner?.videoOwnerRenderer;
  const channel = owner?.title?.runs?.[0]?.text?.replace(/^by /i, '') ?? 'YouTube';
  const channelId = owner?.title?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId ?? null;
  const config = readYouTubeConfig(html);
  const cards = findVideoCards(page.contents);
  let continuation = findContinuation(page.contents);
  const seenTokens = new Set();
  while (continuation && !seenTokens.has(continuation)) {
    seenTokens.add(continuation);
    const response = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${config.INNERTUBE_API_KEY}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: config.INNERTUBE_CONTEXT, continuation }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`Playlist continuation failed: HTTP ${response.status}`);
    const nextPage = await response.json();
    const contents = nextPage.onResponseReceivedActions ?? nextPage.onResponseReceivedEndpoints ?? nextPage.contents;
    cards.push(...findVideoCards(contents));
    continuation = findContinuation(contents);
    console.log(`${title}: found ${cards.length} playlist entries`);
  }
  const uniqueCards = cards.filter((card, index) => cards.findIndex((item) => item.videoId === card.videoId) === index);

  const lessons = [];
  const unavailable = [];
  for (let index = 0; index < uniqueCards.length; index += 4) {
    const group = uniqueCards.slice(index, index + 4);
    const results = await Promise.allSettled(group.map((card, offset) => getLesson(card, index + offset + 1, config)));
    results.forEach((result, offset) => {
      if (result.status === 'fulfilled') lessons.push(result.value);
      else unavailable.push({ order: index + offset + 1, video_id: group[offset].videoId, error: result.reason.message });
    });
    if ((index + 4) % 40 === 0 || index + 4 >= uniqueCards.length) console.log(`${title}: ${lessons.length}/${uniqueCards.length}`);
  }

  if (!lessons.length) throw new Error(`No accessible videos: ${playlistId}; first failure: ${unavailable[0]?.error}`);
  const [categorySlug, categoryName] = categoryFor(title);

  const playlist = {
    playlist_id: playlistId,
    playlist_url: `https://www.youtube.com/playlist?list=${playlistId}`,
    title,
    description,
    channel,
    channel_id: channelId,
    channel_url: channelId ? `https://www.youtube.com/channel/${channelId}` : null,
    category_slug: categorySlug,
    category_name: categoryName,
    reported_video_count: expectedCount,
    hidden_or_unavailable_count: Number.isInteger(expectedCount)
      ? Math.max(expectedCount - uniqueCards.length, 0) : null,
    video_count: lessons.length,
    unavailable,
    lessons,
  };
  const directory = resolve('database/imports');
  await mkdir(directory, { recursive: true });
  const output = resolve(directory, `youtube_${playlistId}.json`);
  await writeFile(output, `${JSON.stringify(playlist, null, 2)}\n`);
  console.log(`Saved ${output}`);
}
