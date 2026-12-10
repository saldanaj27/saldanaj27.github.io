// The personal laptop's music app: a now-playing card over the top tracks and
// artists. Live data comes from the Cloudflare Worker in worker/spotify, when
// one is configured. Otherwise the window keeps the artists rendered at build
// time, or stays hidden when there are none.

type Item = { name?: string; track?: string; artists?: string; url?: string | null; art?: string | null };
type Listening = Item & {
  state: 'playing' | 'recent' | 'none';
  progressMs?: number;
  durationMs?: number;
  fetchedAt?: number;
  topTracks?: Item[];
  topArtists?: Item[];
};

/** How often to ask again while the laptop is open. Matches the Worker's cache. */
const REFRESH_MS = 30_000;

const isLink = (url: unknown): url is string => typeof url === 'string' && url.startsWith('https://open.spotify.com/');
const isArt = (url: unknown): url is string =>
  typeof url === 'string' && /^https:\/\/[a-z0-9-]+\.(scdn\.co|spotifycdn\.com)\//.test(url);

const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function linked(text: string, url: unknown): Node {
  if (!isLink(url)) return document.createTextNode(text);
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.className = 'no-arrow';
  a.textContent = text;
  return a;
}

/** Covers are also drawn onto the 3D screen, which needs a CORS-clean image. */
function cover(img: HTMLImageElement, url: unknown) {
  img.hidden = !isArt(url);
  if (isArt(url) && img.getAttribute('src') !== url) {
    img.crossOrigin = 'anonymous';
    img.src = url;
  }
}

export function initMusic(root: HTMLElement, stage: HTMLElement) {
  const box = stage.querySelector<HTMLElement>('[data-listening]');
  const endpoint = root.dataset.spotifyEndpoint;
  if (!box) return { start() {}, stop() {} };
  const $ = <T extends HTMLElement>(selector: string) => box.querySelector<T>(selector)!;

  const tabs = [...box.querySelectorAll<HTMLButtonElement>('[data-music-tab]')];
  const show = (name: string) => {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.musicTab === name));
    for (const list of box.querySelectorAll<HTMLElement>('[data-music-list]')) {
      list.hidden = list.dataset.musicList !== name;
    }
  };
  for (const tab of tabs) tab.addEventListener('click', () => show(tab.dataset.musicTab!));

  function fill(name: string, items: Item[] | undefined) {
    if (!items?.length) return false;
    $(`[data-music-list="${name}"]`).replaceChildren(
      ...items.map((item) => {
        const li = document.createElement('li');
        const img = document.createElement('img');
        img.alt = '';
        cover(img, item.art);
        const text = document.createElement('span');
        const title = document.createElement('b');
        title.append(linked(item.track ?? item.name ?? '', item.url));
        text.append(title);
        if (item.artists) {
          const by = document.createElement('small');
          by.textContent = item.artists;
          text.append(by);
        }
        li.append(img, text);
        return li;
      }),
    );
    $(`[data-music-tab="${name}"]`).hidden = false;
    return true;
  }

  let data: Listening | null = null;
  let chosen = false;
  let asked = 0;

  /** Moves the progress bar along between answers. */
  function tick() {
    const bar = $('[data-progress]');
    const length = data?.durationMs ?? 0;
    bar.hidden = data?.state !== 'playing' || !length;
    if (bar.hidden) return;
    const since = Math.max(0, Date.now() - (data!.fetchedAt ?? Date.now()));
    const at = Math.min(length, (data!.progressMs ?? 0) + since);
    $('[data-progress-fill]').style.width = `${(at / length) * 100}%`;
    $('[data-progress-at]').textContent = clock(at);
    $('[data-progress-length]').textContent = clock(length);
    // The song is over: ask what came next, without hammering the Worker.
    if (at === length && Date.now() - asked > 10_000) load();
  }

  function render(next: Listening) {
    const tracks = fill('tracks', next.topTracks);
    fill('artists', next.topArtists);
    // Open on top tracks the first time they arrive; later, leave the choice be.
    if (tracks && !chosen) {
      show('tracks');
      chosen = true;
    }
    if (next.state === 'playing' || next.state === 'recent') {
      data = next;
      $('[data-now]').hidden = false;
      const label = next.state === 'playing' ? root.dataset.playingLabel : root.dataset.recentLabel;
      $('[data-listening-label]').textContent = label ?? '';
      $('[data-listening-text]').replaceChildren(linked(next.track ?? '', next.url));
      $('[data-now-artists]').textContent = next.artists ?? '';
      cover($<HTMLImageElement>('[data-now-art]'), next.art);
      box!.toggleAttribute('data-playing', next.state === 'playing');
      tick();
    }
    box!.hidden = false;
  }

  async function load() {
    if (!endpoint) return;
    asked = Date.now();
    try {
      const next: Listening = await (await fetch(endpoint)).json();
      if (next.state !== 'none' || next.topTracks?.length) render(next);
    } catch {
      // Spotify is a nice-to-have. Keep whatever the page already shows.
    }
  }

  let timer = 0;
  return {
    start() {
      if (!endpoint || timer) return;
      if (Date.now() - asked >= REFRESH_MS) load();
      timer = window.setInterval(() => {
        if (document.hidden) return;
        if (Date.now() - asked >= REFRESH_MS) load();
        tick();
      }, 1000);
    },
    stop() {
      window.clearInterval(timer);
      timer = 0;
    },
  };
}
