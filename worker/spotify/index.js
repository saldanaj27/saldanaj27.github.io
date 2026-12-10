// Feeds the desk homepage's music app: what is playing on Spotify, and the top
// tracks and artists of the last four weeks.
// The credentials live here as Worker secrets and never reach the browser.
//
// Response: { state: 'playing' | 'recent', track, artists, url, art,
//             progressMs, durationMs, fetchedAt, topTracks, topArtists }
//       or  { state: 'none' } when there is nothing to show or Spotify fails.

const CACHE_SECONDS = 30;

async function accessToken(env) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: env.SPOTIFY_REFRESH_TOKEN,
    }),
  });
  if (!res.ok) throw new Error(`token request failed: ${res.status}`);
  return (await res.json()).access_token;
}

// Spotify lists an image in several sizes, largest first. The smallest one that
// is still sharp at the size it is shown is enough.
function image(images, atLeast) {
  const fits = [...(images ?? [])].reverse().find((i) => (i.width ?? 0) >= atLeast);
  return (fits ?? images?.[0])?.url ?? null;
}

function describeTrack(track, size = 64) {
  return {
    track: track.name,
    artists: (track.artists ?? []).map((a) => a.name).join(', '),
    url: track.external_urls?.spotify ?? null,
    art: image(track.album?.images, size),
  };
}

function describeArtist(artist) {
  return {
    name: artist.name,
    url: artist.external_urls?.spotify ?? null,
    art: image(artist.images, 64),
  };
}

/** One API call. Null when there is nothing to read, so one failure stays small. */
async function get(path, headers) {
  try {
    const res = await fetch(`https://api.spotify.com/v1/me/${path}`, { headers });
    return res.status === 200 ? await res.json() : null;
  } catch {
    return null;
  }
}

async function current(headers) {
  const now = await get('player/currently-playing', headers);
  // `item` can be a podcast episode or null during ads; only tracks count.
  if (now?.is_playing && now.item?.type === 'track') {
    return {
      state: 'playing',
      ...describeTrack(now.item, 300),
      progressMs: now.progress_ms ?? 0,
      durationMs: now.item.duration_ms ?? 0,
    };
  }
  const recent = await get('player/recently-played?limit=1', headers);
  const track = recent?.items?.[0]?.track;
  return track ? { state: 'recent', ...describeTrack(track, 300) } : { state: 'none' };
}

async function listening(env) {
  const headers = { Authorization: `Bearer ${await accessToken(env)}` };
  const [now, tracks, artists] = await Promise.all([
    current(headers),
    get('top/tracks?time_range=short_term&limit=5', headers),
    get('top/artists?time_range=short_term&limit=5', headers),
  ]);
  return {
    ...now,
    // Answers are cached, so the page needs to know how old the position is.
    fetchedAt: Date.now(),
    topTracks: (tracks?.items ?? []).map((t) => describeTrack(t)),
    topArtists: (artists?.items ?? []).map(describeArtist),
  };
}

export default {
  async fetch(request, env, ctx) {
    const headers = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
      'Content-Type': 'application/json',
      Vary: 'Origin',
    };
    if (request.method !== 'GET') return new Response(null, { status: 405, headers });

    // One cached answer for everyone, so visitors cannot drive Spotify's rate limit.
    const cacheKey = new Request(new URL('/', request.url));
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;

    let body = { state: 'none' };
    try {
      body = await listening(env);
    } catch {
      // A quiet laptop is fine; an error on the homepage is not.
    }
    const response = new Response(JSON.stringify(body), { headers });
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
    return response;
  },
};
