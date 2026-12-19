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

function findVideoCards(value, cards = []) {
  if (!value || typeof value !== 'object') return cards;
  if (value.lockupViewModel?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
    cards.push(value.lockupViewModel);
  }
  for (const child of Object.values(value)) findVideoCards(child, cards);
  return cards;
}

async function getLesson(card, order) {
  const videoId = card.contentId;
  const html = await getPage(`https://www.youtube.com/watch?v=${videoId}&hl=en&gl=US`);
  const player = readPageData(html, 'ytInitialPlayerResponse');
  const video = player.videoDetails;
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
  const cards = findVideoCards(page);
  if (!title || !Number.isInteger(expectedCount) || cards.length !== expectedCount) {
    throw new Error(`Incomplete playlist ${playlistId}: found ${cards.length} of ${expectedCount} videos`);
  }
  const channel = cards[0]?.metadata?.lockupMetadataViewModel?.metadata
    ?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text?.content ?? 'YouTube';

  const lessons = [];
  for (let index = 0; index < cards.length; index += 4) {
    const group = cards.slice(index, index + 4);
    lessons.push(...await Promise.all(group.map((card, offset) => getLesson(card, index + offset + 1))));
    console.log(`${title}: ${lessons.length}/${cards.length}`);
  }

  const playlist = {
    playlist_id: playlistId,
    playlist_url: `https://www.youtube.com/playlist?list=${playlistId}`,
    title,
    description,
    channel,
    category_slug: /candle/i.test(title) ? 'candle-making' : /paint/i.test(title) ? 'painting' : /potter/i.test(title) ? 'pottery' : 'crafts',
    category_name: /candle/i.test(title) ? 'Candle Making' : /paint/i.test(title) ? 'Painting' : /potter/i.test(title) ? 'Pottery' : 'Crafts',
    video_count: lessons.length,
    lessons,
  };
  const directory = resolve('database/imports');
  await mkdir(directory, { recursive: true });
  const output = resolve(directory, `youtube_${playlistId}.json`);
  await writeFile(output, `${JSON.stringify(playlist, null, 2)}\n`);
  console.log(`Saved ${output}`);
}
