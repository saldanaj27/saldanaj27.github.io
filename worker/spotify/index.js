// Answers one question for the desk homepage: what is playing on Spotify?
// The credentials live here as Worker secrets and never reach the browser.
//
// Response: { state: 'playing' | 'recent', track, artists, url }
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

function describe(state, track) {
  return {
    state,
    track: track.name,
    artists: (track.artists ?? []).map((a) => a.name).join(', '),
    url: track.external_urls?.spotify ?? null,
  };
}

async function listening(env) {
  const headers = { Authorization: `Bearer ${await accessToken(env)}` };

  const now = await fetch('https://api.spotify.com/v1/me/player/currently-playing', { headers });
  if (now.status === 200) {
    const json = await now.json();
    // `item` can be a podcast episode or null during ads; only tracks count.
    if (json.is_playing && json.item?.type === 'track') return describe('playing', json.item);
  }

  const recent = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
    headers,
  });
  if (recent.ok) {
    const track = (await recent.json()).items?.[0]?.track;
    if (track) return describe('recent', track);
  }
  return { state: 'none' };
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
