// ─────────────────────────────────────────────────────────────
// video.ts — Video links from any site hunters post on. YouTube, TikTok and
// Twitch videos play on the page; the others open in a new tab.
// Keep the site list in step with runs_video_url_check in the database.
// ─────────────────────────────────────────────────────────────
import { getYouTubeEmbedUrl } from './youtube';

const SITES: [name: string, domains: string[]][] = [
  ['YouTube', ['youtube.com', 'youtu.be']],
  ['TikTok', ['tiktok.com']],
  ['Twitch', ['twitch.tv']],
  ['Bilibili', ['bilibili.com', 'b23.tv']],
  ['Instagram', ['instagram.com']],
  ['Facebook', ['facebook.com', 'fb.watch']],
  ['X', ['x.com', 'twitter.com']],
  ['Vimeo', ['vimeo.com']],
  ['Streamable', ['streamable.com']],
  ['Medal', ['medal.tv']],
];

export interface Video {
  site: string;
  /** Tidied link: https, and the address only if it was pasted without one */
  url: string;
  /** Address for an <iframe>, when the site allows it */
  embedUrl: string | null;
  /** Filmed upright, like TikTok and YouTube Shorts */
  portrait: boolean;
}

/** Reads a pasted link. Null when it isn't a link to a known video site. */
export function parseVideo(text: string | null | undefined): Video | null {
  const raw = text?.trim();
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const site = SITES.find(([, domains]) => domains.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`)))?.[0];
  if (!site || u.pathname === '/' || u.username || u.port) return null;
  u.protocol = 'https:';

  let embedUrl: string | null = null;
  let portrait = false;
  if (site === 'YouTube') {
    embedUrl = getYouTubeEmbedUrl(u.href.replace('/live/', '/embed/'));
    portrait = u.pathname.startsWith('/shorts/');
  } else if (site === 'TikTok') {
    portrait = true;
    // Short links (vm.tiktok.com) don't hold the video's number, so they open in a new tab
    const id = u.pathname.match(/\/(?:video|v)\/(\d+)/)?.[1];
    if (id) embedUrl = `https://www.tiktok.com/player/v1/${id}?rel=0`;
  } else if (site === 'Twitch' && typeof window !== 'undefined') {
    const parent = `parent=${window.location.hostname}`;
    const video = u.pathname.match(/\/videos\/(\d+)/)?.[1];
    const clip =
      u.pathname.match(/\/clip\/([\w-]+)/)?.[1] ??
      (u.hostname === 'clips.twitch.tv' ? u.pathname.match(/^\/([\w-]+)/)?.[1] : undefined);
    const start = u.searchParams.get('t');
    if (video) {
      embedUrl = `https://player.twitch.tv/?video=${video}&${parent}&autoplay=false${start ? `&time=${encodeURIComponent(start)}` : ''}`;
    } else if (clip) embedUrl = `https://clips.twitch.tv/embed?clip=${clip}&${parent}&autoplay=false`;
  }
  return { site, url: u.href, embedUrl, portrait };
}

export const VIDEO_SITE_NAMES = SITES.map(([name]) => name);
