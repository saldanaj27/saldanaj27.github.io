// 2D drawings used as textures in the desk scene: the screens, the two city
// views in the window, the dogs' jerseys and the jacket. All of it is drawn
// here in code. Nothing is copied from a real screen, photo or logo.

/** Site colors, read from the CSS custom properties in global.css. */
export type Palette = {
  bg: string;
  subtle: string;
  text: string;
  muted: string;
  rule: string;
  accent: string;
};

type Ctx = CanvasRenderingContext2D;
export type ScreenPainter = (ctx: Ctx, w: number, h: number, p: Palette) => void;

/** Small seeded random generator, so every visit draws the same picture. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function outline(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

// --- screens ---------------------------------------------------------------
// Each display shows a sketch of what it opens, in the site palette.

/** A little app window: frame, title bar, and room for content. */
function appWindow(ctx: Ctx, p: Palette, x: number, y: number, w: number, h: number) {
  rect(ctx, p.bg, x, y, w, h);
  rect(ctx, p.rule, x, y, w, 14);
  outline(ctx, p.rule, x, y, w, h);
  rect(ctx, p.muted, x + 6, y + 5, 26, 4);
}

/** A soft color blob, for the wallpapers. */
function glow(ctx: Ctx, color: string, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Wallpaper and menu bar. The same blends are in Desk.astro's CSS. */
function desktop(ctx: Ctx, w: number, h: number, base: [string, string], blobs: [string, number, number, number][]) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, base[0]);
  g.addColorStop(1, base[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (const [color, x, y, r] of blobs) glow(ctx, color, w * x, h * y, w * r);
  rect(ctx, 'rgba(16,16,28,0.4)', 0, 0, w, 12);
  rect(ctx, '#ffffff', 8, 4, 30, 4);
  [0, 1, 2, 3].forEach((i) => rect(ctx, 'rgba(255,255,255,0.7)', 48 + i * 26, 5, 16, 3));
}

function tile(ctx: Ctx, color: string, x: number, y: number, s: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, s, s, s * 0.22);
  ctx.fill();
}

// The screens read their content from the real panels in Desk.astro, so the
// small drawing on each display matches what opens when it is clicked,
// including what the visitor left open. index.ts redraws a screen when it
// closes.
let source: HTMLElement | null = null;
/** Where the screen drawings read their content from: the desk's root element. */
export function setScreenSource(root: HTMLElement) {
  source = root;
}
const find = <T extends Element = HTMLElement>(selector: string) => source?.querySelector<T>(selector) ?? null;
const findAll = <T extends Element = HTMLElement>(selector: string) => [...(source?.querySelectorAll<T>(selector) ?? [])];
const textOf = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
/** Hidden by itself or a parent, not counting the screen panel being closed. */
const shut = (el: Element) => Boolean(el.closest('[hidden]:not([data-panel])'));

/** Writes `text` wrapped to `width`, at most `lines` lines. Returns the next y. */
function wrap(ctx: Ctx, text: string, x: number, y: number, width: number, lineH: number, lines = 99) {
  const words = text.split(' ');
  let line = '';
  let n = 0;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      ctx.fillText(line, x, y);
      y += lineH;
      line = word;
      if (++n >= lines) return y;
    } else {
      line = next;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineH;
  }
  return y;
}

function font(ctx: Ctx, size: number, family: 'sans' | 'serif' | 'mono', weight = 400) {
  const stack = { sans: 'system-ui, sans-serif', serif: 'Georgia, serif', mono: 'ui-monospace, Menlo, monospace' }[family];
  ctx.font = `${weight} ${size}px ${stack}`;
  ctx.textBaseline = 'top';
}

function roundRect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number, r: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** A macOS-style menu bar with a name and a clock. */
function menubar(ctx: Ctx, w: number, h: number, name: string) {
  rect(ctx, 'rgba(16,16,28,0.4)', 0, 0, w, h);
  font(ctx, h * 0.62, 'sans', 600);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, h * 0.5, h * 0.2);
  font(ctx, h * 0.62, 'sans');
  let x = h * 0.5 + ctx.measureText(name).width + h;
  for (const item of ['File', 'Edit', 'View', 'Window']) {
    ctx.fillText(item, x, h * 0.2);
    x += ctx.measureText(item).width + h * 0.8;
  }
  const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date());
  ctx.textAlign = 'right';
  ctx.fillText(clock, w - h * 0.5, h * 0.2);
  ctx.textAlign = 'left';
}

/**
 * Where the monitor's reader starts, as a fraction of the screen. Measured
 * when the screen was last open; before that, worked out from the size the
 * screen will open at.
 */
function readerLeft() {
  const reader = find('.reader');
  if (reader?.dataset.left) return Number(reader.dataset.left);
  const stage = find('.desk-stage');
  if (!stage) return 0.2;
  // The monitor's screen is 0.59 by 0.335 and opens at 90% of the view.
  const width = Math.min(stage.clientWidth * 0.9, stage.clientHeight * 0.9 * (0.59 / 0.335));
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return width < 62 * rem ? (5.1 * rem) / width : 0.2;
}

const ICON_COLORS: Record<string, string> = {
  About: '#8e8e96',
  Projects: '#62b5f5',
  Resume: '#ffffff',
  LinkedIn: '#0a66c2',
  GitHub: '#ffffff',
  Email: '#2f8cf0',
};

/** Monitor: wallpaper, icon column, and the reader showing About or Projects. */
export const paintMonitor: ScreenPainter = (ctx, w, h, p) => {
  desktop(ctx, w, h, ['#2b2d6e', '#7a3b69'], [
    ['#5b6ee1', 0.6, 0, 0.55],
    ['#c8553d', 0.1, 1, 0.5],
    ['#f2a65a', 0.85, 1.1, 0.5],
  ]);
  const bar = Math.round(h * 0.04);
  menubar(ctx, w, bar, 'Javier Saldana');

  // Icon column, flush left.
  const view = find('[data-view-pane]:not([hidden])')?.dataset.viewPane ?? 'about';
  const icons = findAll('.icons a');
  const cell = (h - bar) / Math.max(icons.length + 0.5, 6.5);
  icons.forEach((a, i) => {
    const label = textOf(a);
    const y = bar + cell * 0.3 + i * cell;
    if (a.dataset.view === view) roundRect(ctx, 'rgba(255,255,255,0.22)', 3, y - 2, cell * 0.95, cell * 0.92, 4);
    tile(ctx, ICON_COLORS[label] ?? '#cccccc', 3 + cell * 0.25, y + 1, cell * 0.45);
    font(ctx, cell * 0.16, 'sans', 600);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, 3 + cell * 0.47, y + cell * 0.55);
    ctx.textAlign = 'left';
  });

  // Reader: where it really starts. 80% of the screen on a wide one; on a
  // narrow one it widens up to the icon column (see Desk.astro).
  const x0 = w * readerLeft();
  const rw = w - x0;
  rect(ctx, 'rgba(0,0,0,0.2)', x0 - 4, bar, 4, h);
  rect(ctx, p.bg, x0, bar, rw, h - bar);
  const rb = Math.round(h * 0.05);
  rect(ctx, p.subtle, x0, bar, rw, rb);
  rect(ctx, p.rule, x0, bar + rb, rw, 1);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(x0 + rb * 0.6, bar + rb / 2, rb * 0.28, 0, Math.PI * 2);
  ctx.fill();
  font(ctx, rb * 0.42, 'sans', 600);
  ctx.fillStyle = p.text;
  ctx.fillText('Javier Saldana', x0 + rb, bar + rb * 0.3);
  // The view's own content, in reading order.
  const pane = find(`[data-view-pane="${view}"]`);
  if (!pane) return;
  const pad = rw * 0.045;
  const x = x0 + pad;
  const width = rw - pad * 2;
  const base = h * 0.024;
  let y = bar + rb + pad * 0.8;
  ctx.fillStyle = p.muted;
  font(ctx, base * 0.72, 'mono');
  y = wrap(ctx, textOf(pane.querySelector('.hero .label')).toUpperCase(), x, y, width, base, 2) + base * 0.2;
  ctx.fillStyle = p.text;
  font(ctx, base * 1.9, 'serif', 700);
  ctx.fillText(textOf(pane.querySelector('.hero h2')), x, y);
  y += base * 2.3;
  font(ctx, base * 1.1, 'serif');
  y = wrap(ctx, textOf(pane.querySelector('.hero .lead')), x, y, width, base * 1.4, 3) + base * 0.4;
  const intro = pane.querySelector('.intro p, :scope > p:not(.links):not(.tags)');
  if (intro) {
    font(ctx, base * 0.9, 'serif');
    y = wrap(ctx, textOf(intro), x, y, width, base * 1.2, 5) + base * 0.5;
  }
  const tiles = [...pane.querySelectorAll('.tiles li')];
  if (tiles.length) {
    const tw = (width - base * 0.6 * (tiles.length - 1)) / tiles.length;
    tiles.forEach((li, i) => {
      const tx = x + i * (tw + base * 0.6);
      outline(ctx, p.rule, tx, y, tw, base * 3);
      font(ctx, base * 1.15, 'mono');
      ctx.fillStyle = p.accent;
      ctx.fillText(textOf(li.querySelector('.value')), tx + base * 0.4, y + base * 0.35);
      font(ctx, base * 0.6, 'mono');
      ctx.fillStyle = p.muted;
      wrap(ctx, textOf(li.querySelector('.label')).toUpperCase(), tx + base * 0.4, y + base * 1.7, tw - base * 0.8, base * 0.7, 2);
    });
    y += base * 3.6;
  }
  const columns = [...pane.querySelectorAll('.cols > section')];
  if (columns.length) {
    const cw = (width - base) / 2;
    let bottom = y;
    columns.forEach((col, i) => {
      let cy = y;
      for (const el of col.children) {
        if (el.tagName === 'H3') {
          font(ctx, base * 0.7, 'mono', 700);
          ctx.fillStyle = p.accent;
          ctx.fillText(textOf(el).toUpperCase(), x + i * (cw + base), cy);
          cy += base * 1.0;
        } else {
          font(ctx, base * 0.85, 'serif');
          ctx.fillStyle = p.text;
          cy = wrap(ctx, textOf(el), x + i * (cw + base), cy, cw, base * 1.15, 6) + base * 0.4;
        }
      }
      bottom = Math.max(bottom, cy);
    });
    y = bottom;
  }
  const looking = pane.querySelector('.looking');
  if (looking && y < h - base * 4) {
    font(ctx, base * 0.7, 'mono', 700);
    ctx.fillStyle = p.accent;
    ctx.fillText(textOf(looking.querySelector('h3')).toUpperCase(), x, y);
    font(ctx, base * 0.85, 'serif');
    ctx.fillStyle = p.text;
    wrap(ctx, textOf(looking.querySelector('p')), x, y + base, width, base * 1.15, 3);
  }
};

/** Work laptop: the IDE as it stands, with the tree, any README and the terminal. */
export const paintWork: ScreenPainter = (ctx, w, h) => {
  const s = h / 300;
  rect(ctx, '#141517', 0, 0, w, h);
  glow(ctx, 'rgba(120,70,170,0.45)', 0, 0, w * 0.3);
  // Toolbar
  const tb = 16 * s;
  [0, 1, 2].forEach((i) => {
    ctx.fillStyle = '#4a4c51';
    ctx.beginPath();
    ctx.arc(8 * s + i * 8 * s, tb / 2, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  tile(ctx, '#b05ac8', 34 * s, tb / 2 - 4 * s, 8 * s);
  font(ctx, 6.5 * s, 'sans');
  ctx.fillStyle = '#dfe1e5';
  ctx.fillText('work', 45 * s, tb / 2 - 3.5 * s);
  ctx.fillText('main', 72 * s, tb / 2 - 3.5 * s);
  ctx.textAlign = 'right';
  ctx.fillText('Application', w - 40 * s, tb / 2 - 3.5 * s);
  ctx.textAlign = 'left';
  rect(ctx, '#5fb865', w - 34 * s, tb / 2 - 3 * s, 5 * s, 6 * s);

  const term = find('[data-term]');
  const termOpen = Boolean(term && !term.hidden);
  const status = 12 * s;
  const strip = 16 * s;
  const bottom = h - status;
  const termTop = termOpen ? bottom - (bottom - tb) * 0.4 : bottom;
  const panel = (x: number, y: number, pw: number, ph: number, color: string) => roundRect(ctx, color, x, y, pw, ph, 5 * s);
  const treeW = Math.max(w * 0.3, 90 * s);
  panel(strip, tb, treeW, termTop - tb - (termOpen ? 3 * s : 0), '#1e1f22');
  const ex = strip + treeW + 3 * s;
  const ew = w - ex - strip;
  panel(ex, tb, ew, termTop - tb - (termOpen ? 3 * s : 0), '#191a1c');
  // Strip icons
  [0, 1, 2].forEach((i) => rect(ctx, i ? '#8c9099' : '#dfe1e5', 5 * s, tb + 6 * s + i * 14 * s, 6 * s, 5 * s));
  [0, 1].forEach((i) => rect(ctx, '#8c9099', w - 11 * s, tb + 6 * s + i * 14 * s, 6 * s, 5 * s));

  // Tree, from the real one: indentation, open folders, the current README.
  font(ctx, 6.5 * s, 'sans', 600);
  ctx.fillStyle = '#dfe1e5';
  ctx.fillText('Project', strip + 6 * s, tb + 5 * s);
  let y = tb + 17 * s;
  font(ctx, 6.5 * s, 'sans');
  for (const row of findAll('.tree .row')) {
    if (shut(row) || y > termTop - 10 * s) continue;
    let nests = 0;
    for (let el = row.parentElement; el && !el.matches('.tree'); el = el.parentElement) if (el.matches('.nest')) nests++;
    const depth = nests + (row.matches('.plain, .file') ? 0.6 : 0);
    const x = strip + 6 * s + depth * 8 * s;
    if (row.matches('.root') || row.getAttribute('aria-current') === 'true') rect(ctx, row.matches('.root') ? '#2b2d30' : '#2e436e', strip + 3 * s, y - 2 * s, treeW - 6 * s, 10.5 * s);
    const name = textOf(row).replace(/^›\s*/, '').replace(/^M↓/, '');
    const folder = Boolean(row.querySelector('svg'));
    if (folder) rect(ctx, row.matches('.dir') ? '#548af7' : '#8c9099', x, y + 1 * s, 6 * s, 5 * s);
    if (row.matches('.file')) {
      ctx.fillStyle = '#548af7';
      ctx.fillText('M↓', x, y);
    }
    ctx.fillStyle = row.matches('.deco:not(.root)') ? '#a6a9b0' : '#dfe1e5';
    ctx.fillText(name, x + (folder || row.matches('.file') ? 10 * s : 0), y);
    y += 10.5 * s;
  }

  // Editor: the open README, or the shortcut hints.
  const pane = find('[data-pane]:not([hidden])');
  const ey = tb;
  if (pane) {
    roundRect(ctx, '#22304d', ex + 4 * s, ey + 3 * s, 50 * s, 10 * s, 3 * s);
    font(ctx, 6 * s, 'sans');
    ctx.fillStyle = '#dfe1e5';
    ctx.fillText('README.md', ex + 10 * s, ey + 5 * s);
    rect(ctx, '#2b2d30', ex, ey + 15 * s, ew, 1);
    let ty = ey + 22 * s;
    const tx = ex + 12 * s;
    const tw = ew - 24 * s;
    for (const el of pane.children) {
      if (ty > termTop - 12 * s) break;
      if (el.tagName === 'H1') {
        font(ctx, 13 * s, 'sans', 700);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(textOf(el), tx, ty);
        ty += 18 * s;
      } else if (el.tagName === 'H2') {
        font(ctx, 8.5 * s, 'sans', 700);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(textOf(el), tx, ty + 3 * s);
        rect(ctx, '#2b2d30', tx, ty + 14 * s, tw, 1);
        ty += 18 * s;
      } else if (el.matches('.chips')) {
        let cx = tx;
        font(ctx, 5.5 * s, 'mono');
        for (const chip of el.querySelectorAll('code')) {
          const cw = ctx.measureText(textOf(chip)).width + 5 * s;
          roundRect(ctx, '#2b2d30', cx, ty, cw, 8 * s, 2 * s);
          ctx.fillStyle = '#dfe1e5';
          ctx.fillText(textOf(chip), cx + 2.5 * s, ty + 1.5 * s);
          cx += cw + 3 * s;
        }
        ty += 12 * s;
      } else if (el.tagName === 'PRE') {
        roundRect(ctx, '#2b2d30', tx, ty, tw, 12 * s, 3 * s);
        font(ctx, 5.5 * s, 'mono');
        ctx.fillStyle = '#dfe1e5';
        ctx.fillText(textOf(el), tx + 4 * s, ty + 3.5 * s);
        ty += 16 * s;
      } else {
        font(ctx, 6 * s, 'sans');
        ctx.fillStyle = '#c9ccd2';
        ty = wrap(ctx, textOf(el), tx, ty, tw, 8.5 * s, 4) + 4 * s;
      }
    }
  } else {
    font(ctx, 6 * s, 'sans');
    let hy = (tb + termTop) / 2 - 22 * s;
    for (const row of findAll('.empty dl > div')) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8c9099';
      ctx.fillText(textOf(row.querySelector('dt')), ex + ew / 2 - 3 * s, hy);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6ea0ff';
      ctx.fillText(textOf(row.querySelector('dd')), ex + ew / 2 + 3 * s, hy);
      hy += 10 * s;
    }
  }

  // Terminal, with its last lines.
  if (termOpen) {
    panel(strip, termTop, w - strip * 2, bottom - termTop - 2 * s, '#191a1c');
    font(ctx, 5.5 * s, 'sans');
    ctx.fillStyle = '#dfe1e5';
    ctx.fillText('Terminal', strip + 6 * s, termTop + 3 * s);
    font(ctx, 5.5 * s, 'mono');
    const lines = findAll('[data-term-log] p').map((p) => ({ text: textOf(p), kind: p.className }));
    const room = Math.floor((bottom - termTop - 22 * s) / (7.5 * s));
    let ly = termTop + 13 * s;
    for (const line of lines.slice(-room)) {
      ctx.fillStyle = line.kind.includes('err') ? '#f07178' : line.kind.includes('cmd') ? '#dfe1e5' : '#b9bcc2';
      ctx.fillText(line.text.slice(0, 90), strip + 6 * s, ly);
      ly += 7.5 * s;
    }
    ctx.fillStyle = '#8fd17a';
    ctx.fillText('javier@desk ~/work %', strip + 6 * s, ly);
  }
  // Status bar breadcrumb.
  font(ctx, 5.5 * s, 'sans');
  ctx.fillStyle = '#8c9099';
  ctx.fillText(textOf(find('[data-editor-path]')) || 'work', 8 * s, h - 9 * s);
  ctx.textAlign = 'right';
  ctx.fillText('1:1   LF   UTF-8   4 spaces', w - 8 * s, h - 9 * s);
  ctx.textAlign = 'left';
};

/** Default window places, as in Desk.astro's CSS, in fractions of the screen. */
const WINDOW_AT: Record<string, [number, number, number]> = {
  notes: [0.03, 0.09, 0.36],
  photos: [0.42, 0.07, 0.25],
  music: [0.71, 0.08, 0.26],
  mines: [0.72, 0.3, 0.24],
};

/** Personal laptop: the windows as the visitor left them, and the dock. */
export const paintPersonal: ScreenPainter = (ctx, w, h, p) => {
  desktop(ctx, w, h, ['#123a4a', '#2a2350'], [
    ['#2aa198', 0.2, 0, 0.5],
    ['#e07a5f', 0.9, 0.9, 0.5],
    ['#3d5a80', 0.5, 1.1, 0.5],
  ]);
  const bar = Math.round(h * 0.04);
  menubar(ctx, w, bar, 'Desktop');
  const s = h / 300;
  const windows = findAll('[data-window]')
    .filter((win) => !win.hidden)
    .sort((a, b) => Number(a.style.zIndex || 0) - Number(b.style.zIndex || 0));
  for (const win of windows) {
    const id = win.dataset.window!;
    const [dx, dy, dw] = WINDOW_AT[id] ?? [0.1, 0.1, 0.3];
    const x = (win.dataset.rx ? Number(win.dataset.rx) : dx) * w;
    const y = (win.dataset.ry ? Number(win.dataset.ry) : dy) * h;
    const ww = dw * w;
    const title = 9 * s;
    const body = (bh: number, color = p.bg) => {
      rect(ctx, 'rgba(0,0,0,0.25)', x + 2, y + 3, ww, bh + title);
      rect(ctx, color, x, y + title, ww, bh);
      rect(ctx, id === 'notes' ? '#f7d54a' : p.subtle, x, y, ww, title);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x + 6 * s + i * 6 * s, y + title / 2, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      });
      font(ctx, 5.5 * s, 'mono');
      ctx.fillStyle = id === 'notes' ? '#5c4a07' : p.muted;
      ctx.fillText(textOf(win.querySelector('.bar')), x + 26 * s, y + 2 * s);
    };
    if (id === 'notes') {
      const bh = 150 * s;
      body(bh, '#fffbea');
      for (let ly = y + title + 12 * s; ly < y + title + bh; ly += 9 * s) rect(ctx, '#d9e4ef', x, ly, ww, 1);
      rect(ctx, '#f0a3a3', x + 10 * s, y + title, 1, bh);
      rect(ctx, '#2c2a24', x + 16 * s, y + title + 8 * s, 18 * s, 18 * s);
      rect(ctx, '#f7d54a', x + 17 * s, y + title + 9 * s, 16 * s, 8 * s);
      rect(ctx, '#e07a5f', x + 17 * s, y + title + 17 * s, 16 * s, 8 * s);
      font(ctx, 9 * s, 'serif', 700);
      ctx.fillStyle = '#2c2a24';
      ctx.fillText(textOf(win.querySelector('h2')), x + 40 * s, y + title + 9 * s);
      let ry = y + title + 34 * s;
      for (const row of win.querySelectorAll('.stats > div')) {
        font(ctx, 4.5 * s, 'mono');
        ctx.fillStyle = '#8a826c';
        ctx.fillText(textOf(row.querySelector('dt')).toUpperCase(), x + 16 * s, ry + 1 * s);
        font(ctx, 5.5 * s, 'serif');
        ctx.fillStyle = '#2c2a24';
        ctx.fillText(textOf(row.querySelector('dd')), x + 40 * s, ry);
        ry += 9 * s;
      }
      ry += 6 * s;
      for (const badge of win.querySelectorAll('.badges li')) {
        if (ry > y + title + bh - 10 * s) break;
        font(ctx, 5 * s, 'serif');
        const bw = ctx.measureText(`★ ${textOf(badge)}`).width + 8 * s;
        roundRect(ctx, '#2c2a24', x + 17 * s, ry + 1 * s, bw, 8 * s, 4 * s);
        roundRect(ctx, '#ffffff', x + 16 * s, ry, bw, 8 * s, 4 * s);
        ctx.fillStyle = '#2c2a24';
        ctx.fillText(`★ ${textOf(badge)}`, x + 20 * s, ry + 1.5 * s);
        ry += 11 * s;
      }
    } else if (id === 'photos') {
      const ih = ww * 1.25;
      body(ih + 24 * s);
      const img = win.querySelector<HTMLImageElement>('img[data-photo]:not([hidden])');
      const ix = x + 4 * s;
      const iy = y + title + 4 * s;
      const iw = ww - 8 * s;
      if (img?.complete && img.naturalWidth) {
        const scale = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
        const sw = iw / scale;
        const sh = ih / scale;
        ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, ix, iy, iw, ih);
      } else {
        rect(ctx, '#c8a682', ix, iy, iw, ih);
      }
      font(ctx, 5.5 * s, 'mono');
      ctx.fillStyle = p.muted;
      ctx.textAlign = 'center';
      ctx.fillText(textOf(win.querySelector('[data-photo-count]')), x + ww / 2, iy + ih + 6 * s);
      ctx.textAlign = 'left';
    } else if (id === 'music') {
      body(30 * s);
      font(ctx, 5 * s, 'mono');
      ctx.fillStyle = p.muted;
      ctx.fillText(textOf(win.querySelector('[data-listening-label]')).toUpperCase(), x + 6 * s, y + title + 6 * s);
      font(ctx, 6 * s, 'serif');
      ctx.fillStyle = p.text;
      wrap(ctx, textOf(win.querySelector('[data-listening-text]')), x + 6 * s, y + title + 15 * s, ww - 12 * s, 8 * s, 2);
    } else if (id === 'mines') {
      const cells = [...win.querySelectorAll<HTMLElement>('[data-cell]')];
      const n = Math.round(Math.sqrt(cells.length)) || 8;
      const c = (ww - 10 * s) / n;
      body(c * n + 22 * s);
      font(ctx, 5 * s, 'mono');
      ctx.fillStyle = p.muted;
      ctx.fillText(textOf(win.querySelector('[data-mines-status]')).toUpperCase(), x + 5 * s, y + title + 5 * s);
      cells.forEach((cell, i) => {
        const state = cell.dataset.state;
        const cx = x + 5 * s + (i % n) * c;
        const cy = y + title + 16 * s + Math.floor(i / n) * c;
        rect(ctx, state === 'open' ? p.subtle : state === 'mine' ? '#e5484d' : p.rule, cx, cy, c - 1, c - 1);
        const count = cell.dataset.count;
        if (state === 'open' && count && count !== '0') {
          font(ctx, c * 0.6, 'mono', 700);
          ctx.fillStyle = count === '1' ? p.accent : p.text;
          ctx.fillText(count, cx + c * 0.28, cy + c * 0.15);
        }
        if (state === 'flag') rect(ctx, p.accent, cx + c * 0.35, cy + c * 0.25, c * 0.3, c * 0.4);
      });
    }
  }
  // Dock
  const docks = findAll('[data-dock]').filter((b) => !shut(b));
  const dw = docks.length * 26 * s + 8 * s;
  roundRect(ctx, 'rgba(255,255,255,0.3)', w / 2 - dw / 2, h - 30 * s, dw, 26 * s, 8 * s);
  const DOCK: Record<string, string> = { notes: '#f7d54a', photos: '#7cc4f5', music: '#a45ee5', mines: '#4a4d57' };
  docks.forEach((b, i) => tile(ctx, DOCK[b.dataset.dock!] ?? '#cccccc', w / 2 - dw / 2 + 5 * s + i * 26 * s, h - 27 * s, 20 * s));
};

// --- cities ----------------------------------------------------------------

type Layer = { color: string; minH: number; maxH: number; minW: number; maxW: number; lit?: number };

/** A row of buildings with setbacks, antennas and lit windows. */
function skyline(ctx: Ctx, rand: () => number, w: number, base: number, h: number, layer: Layer, windowColor: string) {
  for (let x = -10; x < w; ) {
    const bw = layer.minW + rand() * (layer.maxW - layer.minW);
    const bh = (layer.minH + rand() * (layer.maxH - layer.minH)) * h;
    building(ctx, rand, x, base, bw, bh, layer.color, windowColor, layer.lit ?? 0);
    x += bw + rand() * 6;
  }
}

function building(
  ctx: Ctx,
  rand: () => number,
  x: number,
  base: number,
  bw: number,
  bh: number,
  color: string,
  windowColor: string,
  lit: number,
) {
  rect(ctx, color, x, base - bh, bw, bh);
  // Setback and antenna on some roofs.
  if (rand() < 0.45) rect(ctx, color, x + bw * 0.2, base - bh - bw * 0.3, bw * 0.6, bw * 0.3);
  if (rand() < 0.25) rect(ctx, color, x + bw / 2 - 1, base - bh - bw * 0.9, 2, bw * 0.9);
  if (!lit) return;
  ctx.fillStyle = windowColor;
  for (let wy = base - bh + 8; wy < base - 8; wy += 10) {
    for (let wx = x + 5; wx < x + bw - 6; wx += 8) {
      if (rand() < lit) ctx.fillRect(wx, wy, 4, 5);
    }
  }
}

function stars(ctx: Ctx, rand: () => number, w: number, h: number) {
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.3 + rand() * 0.6;
    ctx.fillRect(rand() * w, rand() * h * 0.55, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function gradient(ctx: Ctx, w: number, h: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  rect(ctx, g as unknown as string, 0, 0, w, h);
}

function cloud(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [dx, dy, r] of [[0, 0, 26], [28, -10, 32], [62, 0, 24], [30, 8, 30]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.2, r * s * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** New York: packed towers, two landmark spires, a suspension bridge over the river. */
function paintNewYork(ctx: Ctx, w: number, h: number, night: boolean) {
  const rand = seeded(27);
  const lit = night ? '#ffd98a' : 'rgba(255,255,255,0.28)';
  gradient(ctx, w, h, night ? [[0, '#0a1128'], [1, '#2b3a66']] : [[0, '#6fb0e6'], [1, '#dbeefb']]);
  if (night) stars(ctx, rand, w, h);
  else {
    cloud(ctx, w * 0.12, h * 0.16, 1);
    cloud(ctx, w * 0.62, h * 0.1, 0.8);
  }
  const base = h * 0.86;
  skyline(ctx, rand, w, base, h, { color: night ? '#1b2748' : '#a9bdd4', minH: 0.22, maxH: 0.5, minW: 22, maxW: 44 }, lit);
  skyline(ctx, rand, w, base, h, { color: night ? '#141d38' : '#6f839d', minH: 0.3, maxH: 0.6, minW: 30, maxW: 56, lit: night ? 0.4 : 0.5 }, lit);

  // Stepped tower with a needle.
  const tall = night ? '#0f1730' : '#56687f';
  let x = w * 0.34;
  building(ctx, rand, x - 38, base, 76, h * 0.56, tall, lit, night ? 0.45 : 0.5);
  rect(ctx, tall, x - 26, base - h * 0.64, 52, h * 0.09);
  rect(ctx, tall, x - 14, base - h * 0.7, 28, h * 0.07);
  rect(ctx, tall, x - 2, base - h * 0.82, 4, h * 0.13);
  // Tower with a tiered, pointed crown.
  x = w * 0.7;
  building(ctx, rand, x - 30, base, 60, h * 0.5, tall, lit, night ? 0.45 : 0.5);
  ctx.fillStyle = night ? '#c9cfe0' : '#dfe6ee';
  for (let tier = 0; tier < 4; tier++) {
    const half = 30 - tier * 7;
    const y = base - h * 0.5 - tier * h * 0.035;
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(x, y - h * 0.06);
    ctx.lineTo(x + half, y);
    ctx.fill();
  }
  rect(ctx, night ? '#c9cfe0' : '#dfe6ee', x - 1.5, base - h * 0.76, 3, h * 0.12);

  skyline(ctx, rand, w, base, h, { color: night ? '#0b1126' : '#33435b', minH: 0.12, maxH: 0.36, minW: 34, maxW: 70, lit: night ? 0.5 : 0.45 }, lit);

  // River, then the bridge in front of it.
  gradient2(ctx, 0, base, w, h - base, night ? ['#0a1630', '#060b1c'] : ['#6c9cc4', '#4f7ea8']);
  ctx.strokeStyle = night ? 'rgba(255,217,138,0.35)' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const rx = rand() * w;
    const ry = base + 8 + rand() * (h - base - 12);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 14 + rand() * 20, ry);
    ctx.stroke();
  }
  const stone = night ? '#05070f' : '#4a3a33';
  const deck = h * 0.83;
  const top = h * 0.56;
  const towers = [w * 0.22, w * 0.78];
  ctx.strokeStyle = stone;
  ctx.lineWidth = 3;
  // Main cables, sagging between the towers and running off both edges.
  for (const [from, to] of [[-w * 0.3, towers[0]], [towers[0], towers[1]], [towers[1], w * 1.3]]) {
    ctx.beginPath();
    ctx.moveTo(from, top);
    ctx.quadraticCurveTo((from + to) / 2, deck * 2 - top - 6, to, top);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let sx = from + 12; sx < to; sx += 12) {
      const t = (sx - from) / (to - from);
      const cy = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * (deck * 2 - top - 6) + t * t * top;
      ctx.beginPath();
      ctx.moveTo(sx, cy);
      ctx.lineTo(sx, deck);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
  }
  rect(ctx, stone, 0, deck, w, 7);
  for (const tx of towers) {
    rect(ctx, stone, tx - 17, top - 8, 34, h - top);
    // Twin pointed arches.
    ctx.fillStyle = night ? '#141d38' : '#8fb0cf';
    for (const ax of [tx - 10, tx + 2]) {
      ctx.beginPath();
      ctx.moveTo(ax, deck - 6);
      ctx.lineTo(ax, top + 26);
      ctx.quadraticCurveTo(ax + 4, top + 12, ax + 8, top + 26);
      ctx.lineTo(ax + 8, deck - 6);
      ctx.fill();
    }
  }
}

function gradient2(ctx: Ctx, x: number, y: number, w: number, h: number, colors: [string, string]) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, colors[0]);
  g.addColorStop(1, colors[1]);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function palm(ctx: Ctx, x: number, base: number, height: number, lean: number, color: string) {
  const tx = x + lean;
  const ty = base - height;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + lean * 0.2, base - height * 0.5, tx, ty);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const angle = Math.PI + (i / 8) * Math.PI;
    const reach = 46 + (i % 2) * 10;
    const ex = tx + Math.cos(angle) * reach;
    const ey = ty + Math.sin(angle) * reach * 0.45 + 30;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(angle) * reach * 0.6, ty - 22, ex, ey);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

/** Los Angeles: sunset over the hills, a low downtown, palms up front. */
function paintLosAngeles(ctx: Ctx, w: number, h: number, night: boolean) {
  const rand = seeded(90);
  const lit = '#ffd98a';
  gradient(
    ctx,
    w,
    h,
    night
      ? [[0, '#090d26'], [0.6, '#2a1f4d'], [1, '#5c3a5c']]
      : [[0, '#4b3f8f'], [0.42, '#d9697a'], [0.72, '#f7a55c'], [1, '#ffdf98']],
  );
  if (night) {
    stars(ctx, rand, w, h);
    ctx.fillStyle = '#ece9f4';
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.2, 24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(w * 0.66, h * 0.68, 10, w * 0.66, h * 0.68, 190);
    glow.addColorStop(0, 'rgba(255,244,196,0.95)');
    glow.addColorStop(1, 'rgba(255,244,196,0)');
    rect(ctx, glow as unknown as string, 0, 0, w, h);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(w * 0.66, h * 0.68, 50, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hills on the horizon.
  const hills = (color: string, base: number, bumps: number[]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, base);
    bumps.forEach((bump, i) => {
      const x0 = (i / bumps.length) * w;
      const x1 = ((i + 1) / bumps.length) * w;
      ctx.quadraticCurveTo((x0 + x1) / 2, base - bump * 2, x1, base - (bumps[i + 1] ?? 0) * 0.2);
    });
    ctx.lineTo(w, h);
    ctx.fill();
  };
  hills(night ? '#1c1836' : '#8d5b7c', h * 0.74, [50, 90, 40, 70, 30]);

  // Downtown: a tight cluster, tallest in the middle with a rounded crown.
  const base = h * 0.84;
  const tower = night ? '#100d22' : '#4c3763';
  const cluster: [number, number, number][] = [
    [0.33, 34, 0.2],
    [0.38, 40, 0.3],
    [0.44, 36, 0.38],
    [0.49, 46, 0.5],
    [0.56, 38, 0.36],
    [0.61, 42, 0.27],
    [0.67, 32, 0.18],
  ];
  for (const [at, bw, bh] of cluster) {
    building(ctx, rand, w * at, base, bw, h * bh, tower, lit, night ? 0.5 : 0.22);
  }
  ctx.fillStyle = tower;
  ctx.beginPath();
  ctx.ellipse(w * 0.49 + 23, base - h * 0.5, 23, 16, 0, Math.PI, 0);
  ctx.fill();
  skyline(ctx, rand, w, h * 0.88, h, { color: night ? '#0c0a1a' : '#3a2a4a', minH: 0.03, maxH: 0.08, minW: 26, maxW: 60, lit: night ? 0.5 : 0.2 }, lit);

  const front = night ? '#07060f' : '#241a2e';
  hills(front, h * 0.9, [10, 4, 12, 6]);
  palm(ctx, w * 0.07, h, h * 0.62, 18, front);
  palm(ctx, w * 0.19, h, h * 0.48, -10, front);
  palm(ctx, w * 0.86, h, h * 0.56, 14, front);
  palm(ctx, w * 0.95, h, h * 0.7, -16, front);
}

export function paintCity(ctx: Ctx, w: number, h: number, city: 'ny' | 'la', night: boolean) {
  if (city === 'ny') paintNewYork(ctx, w, h, night);
  else paintLosAngeles(ctx, w, h, night);
}

// --- game day gear ---------------------------------------------------------

const CARDINAL = '#990000';
const GOLD = '#ffcc00';

/**
 * Wraps around a dog's torso: the canvas width runs around the body, with the
 * middle of the canvas on the dog's back. Cardinal mesh, gold stitching,
 * "TROJANS" arched over "80".
 */
export function paintJersey(ctx: Ctx, w: number, h: number) {
  rect(ctx, CARDINAL, 0, 0, w, h);
  ctx.fillStyle = '#7c0000';
  for (let y = 5; y < h; y += 9) {
    for (let x = (y % 2) * 4 + 2; x < w; x += 9) ctx.fillRect(x, y, 3, 3);
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 6]);
  for (const y of [10, h - 10]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  // The texture's top edge sits at the dog's tail, so the lettering is drawn
  // upside down to read from behind the dog. It is also stretched, because
  // the canvas covers more of the body's girth than its length.
  ctx.rotate(Math.PI);
  ctx.scale(1, 1.5);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px Arial, Helvetica, sans-serif';
  [...'TROJANS'].forEach((letter, i) => {
    const angle = (i - 3) * 0.14;
    ctx.save();
    ctx.translate(Math.sin(angle) * 120, 76 - Math.cos(angle) * 120);
    ctx.rotate(angle);
    ctx.fillText(letter, 0, 0);
    ctx.restore();
  });
  ctx.font = 'bold 62px Arial, Helvetica, sans-serif';
  ctx.fillText('80', 0, 12);
  ctx.restore();
}

/**
 * Right half of the jacket's outline, in meters, from the collar round to the
 * hem. The left half mirrors it. Shared by the 3D shape and its texture.
 */
export const JACKET_OUTLINE: [number, number][] = [
  [0.075, 0.3],
  [0.09, 0.235],
  [0.225, 0.19],
  [0.335, -0.2],
  [0.25, -0.225],
  [0.195, 0.0],
  [0.2, -0.3],
];
/** The square, in meters, that the jacket texture covers. */
export const JACKET_SPAN = 0.72;

/** Pullover windbreaker: cardinal, gold piping, quarter zip, "TROJANS" on a sleeve. */
export function paintJacket(ctx: Ctx, size: number) {
  const px = (x: number, y: number): [number, number] => [(x / JACKET_SPAN + 0.5) * size, (0.5 - y / JACKET_SPAN) * size];
  const line = (points: [number, number][], color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(...px(x, y)) : ctx.moveTo(...px(x, y))));
    ctx.stroke();
  };
  rect(ctx, CARDINAL, 0, 0, size, size);

  for (const side of [-1, 1]) {
    const m = (points: [number, number][]) => points.map(([x, y]) => [x * side, y] as [number, number]);
    // Sleeve seam and soft folds.
    line(m([[0.215, 0.185], [0.195, 0.0]]), '#6f0000', 4);
    line(m([[0.25, 0.05], [0.285, -0.12]]), '#860000', 3);
    line(m([[0.12, -0.05], [0.13, -0.22]]), '#860000', 3);
    // Gold piping: collar to shoulder, then down the outside of the sleeve.
    line(m([[0.088, 0.228], [0.218, 0.182], [0.322, -0.196]]), GOLD, 7);
    // Elastic cuff.
    line(m([[0.328, -0.205], [0.252, -0.228]]), '#6f0000', 9);
  }
  // Collar, piped in gold along the top, with a quarter zip below it.
  line([[-0.085, 0.24], [0.085, 0.24]], '#6f0000', 3);
  line([[-0.072, 0.292], [0.072, 0.292]], GOLD, 7);
  line([[0, 0.292], [0, 0.07]], '#5c0000', 5);
  line([[0, 0.29], [0, 0.075]], GOLD, 1.5);
  rect(ctx, GOLD, px(0, 0)[0] - 4, px(0, 0.075)[1], 8, 14);
  // Front pocket and hem.
  line([[-0.12, -0.19], [-0.1, -0.1], [0.1, -0.1], [0.12, -0.19]], '#6f0000', 3);
  line([[-0.2, -0.288], [0.2, -0.288]], '#6f0000', 10);

  // "TROJANS" in small gold letters down one sleeve.
  ctx.save();
  ctx.translate(...px(0.262, -0.02));
  ctx.rotate(Math.PI / 2 - 0.27);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px Arial, Helvetica, sans-serif';
  ctx.fillText('TROJANS', 0, 0);
  ctx.restore();
}

// --- pixel textures (style A) ------------------------------------------------
// Small textures, drawn a pixel at a time and shown unsmoothed, that carry
// the detail the low-poly shapes leave out. See design/style-samples/.

/** Sets one pixel. */
function px(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Mug wall: u wraps around the mug (u = 0 faces the room), rim at the top. */
export function paintMugWall(ctx: Ctx, w: number, h: number) {
  px(ctx, '#fbfaf7', 0, 0, w, h);
  for (let x = 0; x < w; x++) {
    px(ctx, '#e4e1da', x, 0);
    px(ctx, '#d6d3cc', x, h - 1);
    if (x % 3 === 0) px(ctx, '#ecE9e2', x, h - 2);
    px(ctx, '#4f7cc4', x, 8, 1, 2);
  }
  // A crack running down from the rim, right of the front.
  let cx = 10;
  for (let y = 0; y < 12; y++) {
    px(ctx, '#55524c', cx, y);
    if (y % 3 === 1) {
      cx += y % 2 ? 1 : -1;
      px(ctx, '#55524c', cx, y);
    }
    px(ctx, '#bdb9b1', cx + 1, y);
  }
  // Coffee that ran down the front.
  for (const [x, len] of [[2, 9], [3, 12], [4, 7], [6, 4], [46, 5], [47, 3]]) {
    for (let y = 0; y < len; y++) px(ctx, y === len - 1 ? '#5a3e2b' : '#6b4a33', x, y);
  }
  px(ctx, '#4a3020', 3, 12, 1, 2);
}

/** The top of the coffee, with a little crema. */
export function paintCoffeeTop(ctx: Ctx, w: number, h: number) {
  const rand = seeded(5);
  px(ctx, '#3b2a20', 0, 0, w, h);
  for (let i = 0; i < 18; i++) px(ctx, rand() > 0.5 ? '#7a5638' : '#5a3e2b', 4 + Math.floor(rand() * 8), 4 + Math.floor(rand() * 8));
  px(ctx, '#c9a27a', 10, 5, 2, 1);
}

/** A coffee puddle with a couple of drops. Transparent around it. */
export function paintSpill(ctx: Ctx, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const blobs = [[12, 12, 7], [7, 9, 4], [17, 15, 4], [9, 16, 3]];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (blobs.some(([bx, by, r]) => (x - bx) ** 2 + (y - by) ** 2 < r * r)) px(ctx, (x + y) % 7 ? '#5a3e2b' : '#7a5638', x, y);
    }
  }
  px(ctx, '#5a3e2b', 21, 5, 2, 1);
  px(ctx, '#5a3e2b', 3, 20);
  px(ctx, '#a07a55', 10, 10, 2, 1);
}

/** Banana peel: speckles, a darker seam, dark tips. */
export function paintPeel(ctx: Ctx, w: number, h: number) {
  const rand = seeded(9);
  px(ctx, '#e6c84a', 0, 0, w, h);
  for (let x = 0; x < w; x++) px(ctx, '#c9a92e', x, 0);
  for (let i = 0; i < 16; i++) px(ctx, '#8a6a2a', 3 + Math.floor(rand() * (w - 6)), Math.floor(rand() * h));
  for (let y = 0; y < h; y++) {
    px(ctx, '#3d2f1a', 0, y);
    px(ctx, '#6b5523', 1, y);
    px(ctx, '#3d2f1a', w - 1, y);
  }
}

/** Fine grain for a painted surface, like the desk top. */
export function paintGrain(ctx: Ctx, w: number, h: number, base: string, light: string, dark: string) {
  const rand = seeded(7);
  px(ctx, base, 0, 0, w, h);
  for (let i = 0; i < (w * h) / 16; i++) px(ctx, rand() > 0.5 ? dark : light, Math.floor(rand() * w), Math.floor(rand() * h));
}

// A 3 by 5 pixel font for key legends, one row of three per group.
// `<` `>` `^` `v` are arrows.
const GLYPHS: Record<string, string> = {
  A: '.#. #.# ### #.# #.#',
  B: '##. #.# ##. #.# ##.',
  C: '.## #.. #.. #.. .##',
  D: '##. #.# #.# #.# ##.',
  E: '### #.. ##. #.. ###',
  F: '### #.. ##. #.. #..',
  G: '.## #.. #.# #.# .##',
  H: '#.# #.# ### #.# #.#',
  I: '### .#. .#. .#. ###',
  J: '..# ..# ..# #.# .#.',
  K: '#.# #.# ##. #.# #.#',
  L: '#.. #.. #.. #.. ###',
  M: '#.# ### ### #.# #.#',
  N: '##. #.# #.# #.# #.#',
  O: '.#. #.# #.# #.# .#.',
  P: '##. #.# ##. #.. #..',
  Q: '.#. #.# #.# ##. .##',
  R: '##. #.# ##. #.# #.#',
  S: '.## #.. .#. ..# ##.',
  T: '### .#. .#. .#. .#.',
  U: '#.# #.# #.# #.# ###',
  V: '#.# #.# #.# #.# .#.',
  W: '#.# #.# ### ### #.#',
  X: '#.# #.# .#. #.# #.#',
  Y: '#.# #.# .#. .#. .#.',
  Z: '### ..# .#. #.. ###',
  '0': '### #.# #.# #.# ###',
  '1': '.#. ##. .#. .#. ###',
  '2': '##. ..# .#. #.. ###',
  '3': '##. ..# .#. ..# ##.',
  '4': '#.# #.# ### ..# ..#',
  '5': '### #.. ##. ..# ##.',
  '6': '.## #.. ### #.# ###',
  '7': '### ..# .#. .#. .#.',
  '8': '### #.# ### #.# ###',
  '9': '### #.# ### ..# ##.',
  '`': '#.. .#. ... ... ...',
  '-': '... ... ### ... ...',
  '=': '... ### ... ### ...',
  '[': '##. #.. #.. #.. ##.',
  ']': '.## ..# ..# ..# .##',
  '\\': '#.. #.. .#. ..# ..#',
  ';': '... .#. ... .#. #..',
  '\'': '.#. .#. ... ... ...',
  ',': '... ... ... .#. #..',
  '.': '... ... ... ... .#.',
  '/': '..# ..# .#. #.. #..',
  '<': '..# .## ### .## ..#',
  '>': '#.. ##. ### ##. #..',
  '^': '... .#. ### ... ...',
  v: '... ... ### .#. ...',
};

function legend(ctx: Ctx, text: string, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  [...text].forEach((ch, i) => {
    const glyph = GLYPHS[ch];
    if (!glyph) return;
    const bits = glyph.replace(/ /g, '');
    for (let b = 0; b < 15; b++) if (bits[b] === '#') ctx.fillRect(x + i * 4 + (b % 3), y + Math.floor(b / 3), 1, 1);
  });
}

/** Key widths in units, row by row, as on a laptop keyboard. */
const KEY_ROWS: { h: number; keys: [string, number][] }[] = [
  { h: 0.6, keys: [['ESC', 1.5], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 1] as [string, number]), ['', 1.5]] },
  { h: 1, keys: [...'`1234567890-='].map((k) => [k, 1] as [string, number]).concat([['DEL', 2]]) },
  { h: 1, keys: [['TAB', 1.5], ...[...'QWERTYUIOP[]'].map((k) => [k, 1] as [string, number]), ['\\', 1.5]] },
  { h: 1, keys: [['CAPS', 1.8], ...[...'ASDFGHJKL;\''].map((k) => [k, 1] as [string, number]), ['RETURN', 2.2]] },
  { h: 1, keys: [['SHIFT', 2.3], ...[...'ZXCVBNM,./'].map((k) => [k, 1] as [string, number]), ['SHIFT', 2.7]] },
  { h: 1, keys: [['FN', 1], ['CTL', 1], ['OPT', 1], ['CMD', 1.25], ['', 5.5], ['CMD', 1.25], ['OPT', 1], ['arrows', 3]] },
];
/** Units across and down; the texture is `KEY_UNIT` pixels per unit. */
export const KEYBOARD_UNITS = { w: 15, h: KEY_ROWS.reduce((sum, r) => sum + r.h, 0) };
export const KEY_UNIT = 16;

/** A laptop keyboard: every row, real key widths, small legends. No logos. */
export function paintKeyboard(ctx: Ctx, well: string, key: string, ink: string) {
  const U = KEY_UNIT;
  px(ctx, well, 0, 0, KEYBOARD_UNITS.w * U, Math.ceil(KEYBOARD_UNITS.h * U));
  const cap = (label: string, x: number, y: number, w: number, h: number) => {
    px(ctx, key, x + 1, y + 1, w - 2, h - 2);
    px(ctx, 'rgba(255,255,255,0.08)', x + 1, y + 1, w - 2, 1);
    if (label && h >= 7) legend(ctx, label, x + 3, y + 2, ink);
  };
  let y = 0;
  for (const row of KEY_ROWS) {
    const h = Math.round(row.h * U);
    let x = 0;
    for (const [label, units] of row.keys) {
      const w = Math.round(units * U);
      if (label === 'arrows') {
        const k = Math.round(w / 3);
        const half = Math.round(h / 2);
        cap('<', x, y + half, k, h - half);
        cap('^', x + k, y, k, half);
        cap('v', x + k, y + half, k, h - half);
        cap('>', x + 2 * k, y + half, w - 2 * k, h - half);
      } else {
        cap(label, x, y, w, h);
      }
      x += w;
    }
    y += h;
  }
}

/**
 * Fur: short strands of lighter and darker coat over a base. `patch` darkens
 * the last part of the length (u near 1), for grizzled shoulders and head.
 */
export function paintFur(
  ctx: Ctx,
  w: number,
  h: number,
  coat: { base: string; light: string; dark: string; patch?: string },
  seed: number,
) {
  const rand = seeded(seed);
  px(ctx, coat.base, 0, 0, w, h);
  if (coat.patch) {
    for (let x = Math.floor(w * 0.78); x < w; x++) {
      for (let y = 0; y < h; y++) if (rand() < (x - w * 0.78) / (w * 0.22)) px(ctx, coat.patch, x, y);
    }
  }
  for (let i = 0; i < (w * h) / 6; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    // Strands lie along the body (u), not round it.
    const len = 2 + Math.floor(rand() * 3);
    px(ctx, rand() > 0.45 ? coat.light : coat.dark, x, y, len, 1);
  }
}

/** Game day jersey for a dog's body: cardinal mesh, gold hems, "80" on both sides. */
export function paintDogJersey(ctx: Ctx, w: number, h: number) {
  px(ctx, '#990000', 0, 0, w, h);
  for (let y = 0; y < h; y += 2) for (let x = (y / 2) % 2; x < w; x += 2) px(ctx, '#7a0000', x, y);
  px(ctx, '#ffcc00', 0, 0, 2, h);
  px(ctx, '#ffcc00', w - 2, 0, 2, h);
  // Numbers read across the back, so they run around the body (along v).
  for (const v of [0.25, 0.75]) {
    const cx = Math.round(w / 2) - 3;
    const cy = Math.round(h * v) - 4;
    for (const [i, ch] of [...'80'].entries()) {
      const bits = GLYPHS[ch].replace(/ /g, '');
      for (let b = 0; b < 15; b++) {
        if (bits[b] !== '#') continue;
        // Turned a quarter: glyph rows run along x, columns along y.
        px(ctx, '#ffcc00', cx + (4 - Math.floor(b / 3)) * 1, cy + i * 4 + (b % 3), 1, 1);
      }
    }
  }
}

// --- more pixel textures: desk things and room additions -----------------------

/** Controller, seen from above: d-pad, four face buttons, a center pad, sticks' wells. */
export function paintControllerTop(ctx: Ctx, w: number, h: number) {
  px(ctx, '#1c1c20', 0, 0, w, h);
  px(ctx, '#26262b', 1, 1, w - 2, 1);
  px(ctx, '#2c2c33', 11, 3, 10, 6); // center pad
  px(ctx, '#3d6fd1', 12, 1, 8, 1); // light bar
  // D-pad
  px(ctx, '#55555e', 5, 4, 1, 5);
  px(ctx, '#55555e', 3, 6, 5, 1);
  // Face buttons
  px(ctx, '#7a7a85', 26, 4);
  px(ctx, '#7a7a85', 24, 6);
  px(ctx, '#7a7a85', 28, 6);
  px(ctx, '#7a7a85', 26, 8);
  // Stick wells
  px(ctx, '#111114', 9, 10, 3, 3);
  px(ctx, '#111114', 20, 10, 3, 3);
}

/** Pen cup: our own pattern, a band of little triangles. */
export function paintPenCup(ctx: Ctx, w: number, h: number) {
  px(ctx, '#6d7f8c', 0, 0, w, h);
  for (let x = 0; x < w; x += 4) {
    px(ctx, '#e8b44a', x, 6, 3, 1);
    px(ctx, '#e8b44a', x + 1, 5, 1, 1);
  }
  px(ctx, '#5b6b77', 0, h - 2, w, 2);
  px(ctx, '#8394a1', 0, 0, w, 1);
}

/** Gum pack: pale blue with a white wave. No brand. */
export function paintGum(ctx: Ctx, w: number, h: number) {
  px(ctx, '#c9dbe0', 0, 0, w, h);
  for (let x = 0; x < w; x++) px(ctx, '#ffffff', x, Math.round(h / 2 + Math.sin(x / 2) * 1.5));
  px(ctx, '#7fa9b6', 0, 0, w, 1);
}

/** Roller blind fabric: horizontal ribs. */
export function paintBlind(ctx: Ctx, w: number, h: number) {
  px(ctx, '#f1ece0', 0, 0, w, h);
  for (let y = 1; y < h; y += 3) px(ctx, '#e3dccb', 0, y, w, 1);
}

/** Low pile carpet. */
export function paintCarpet(ctx: Ctx, w: number, h: number) {
  paintGrain(ctx, w, h, '#7d756d', '#877f76', '#716a62');
}

/** A woven rug: dark navy, a tan border, rows of rust and gold diamonds. */
export function paintRug(ctx: Ctx, w: number, h: number) {
  px(ctx, '#1d2640', 0, 0, w, h);
  px(ctx, '#b89a6e', 2, 2, w - 4, h - 4);
  px(ctx, '#1d2640', 4, 4, w - 8, h - 8);
  for (let y = 8; y < h - 8; y += 8) {
    for (let x = 8; x < w - 8; x += 8) {
      const color = (x + y) % 16 ? '#a8523a' : '#d4a246';
      px(ctx, color, x + 2, y, 1, 1);
      px(ctx, color, x + 1, y + 1, 3, 1);
      px(ctx, color, x, y + 2, 5, 1);
      px(ctx, color, x + 1, y + 3, 3, 1);
      px(ctx, color, x + 2, y + 4, 1, 1);
    }
  }
  for (let x = 0; x < w; x += 2) {
    px(ctx, '#b89a6e', x, 0);
    px(ctx, '#b89a6e', x, h - 1);
  }
}

/** Map print: a rough US landmass, LA and New York, a dotted line between. */
/** The LA to NYC map. With `plane` (0 to 1), a plane on the route and a solid trail behind it. */
export function paintMap(ctx: Ctx, w: number, h: number, plane?: number) {
  px(ctx, '#f1e6cc', 0, 0, w, h);
  // A rough continent: rows of (start, end) as fractions of the width.
  const rows = [[0.12, 0.3], [0.08, 0.86], [0.06, 0.9], [0.06, 0.88], [0.08, 0.86], [0.1, 0.82], [0.14, 0.78], [0.22, 0.7], [0.4, 0.62], [0.46, 0.52]];
  const top = Math.round(h * 0.18);
  const rowH = (h * 0.66) / rows.length;
  rows.forEach(([a, b], i) => px(ctx, '#bfd3a8', Math.round(a * w), Math.round(top + i * rowH), Math.round((b - a) * w), Math.ceil(rowH)));
  const la: [number, number] = [Math.round(w * 0.12), Math.round(h * 0.62)];
  const ny: [number, number] = [Math.round(w * 0.84), Math.round(h * 0.38)];
  const route = (t: number): [number, number] => [
    la[0] + (ny[0] - la[0]) * t,
    la[1] + (ny[1] - la[1]) * t - Math.sin(t * Math.PI) * h * 0.22,
  ];
  // Dotted arc, solid where the plane has already flown.
  for (let t = 0; t <= 1; t += 0.0175) {
    const [x, y] = route(t);
    const flown = plane !== undefined && t <= plane;
    if (flown || Math.round(t / 0.0175) % 4 < 2) px(ctx, '#b33a3a', Math.round(x), Math.round(y));
  }
  px(ctx, '#b33a3a', la[0] - 1, la[1] - 1, 3, 3);
  px(ctx, '#b33a3a', ny[0] - 1, ny[1] - 1, 3, 3);
  legend(ctx, 'LA', la[0] - 3, la[1] + 3, '#3b3226');
  legend(ctx, 'NYC', ny[0] - 9, ny[1] + 3, '#3b3226');
  if (plane === undefined) return;
  // The plane: a body along its heading, wings across it, a small tail.
  const [x, y] = route(plane);
  const [x2, y2] = route(Math.min(plane + 0.01, 1));
  const [x1, y1] = route(Math.max(plane - 0.01, 0));
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const dx = (x2 - x1) / len;
  const dy = (y2 - y1) / len;
  const dot = (along: number, across: number) => px(ctx, '#23324f', Math.round(x + dx * along - dy * across), Math.round(y + dy * along + dx * across));
  for (let k = -2; k <= 2; k++) dot(k, 0);
  for (const s of [-2, -1, 1, 2]) dot(0, s);
  for (const s of [-1, 1]) dot(-2, s);
}

/** Peru's flag: red, white, red, upright bands. */
export function paintPeruFlag(ctx: Ctx, w: number, h: number) {
  const third = Math.round(w / 3);
  px(ctx, '#d91023', 0, 0, third, h);
  px(ctx, '#ffffff', third, 0, w - 2 * third, h);
  px(ctx, '#d91023', w - third, 0, third, h);
}

/** A book's spine: a band or two and a title bar. */
export function paintSpine(ctx: Ctx, w: number, h: number, base: string, ink: string, seed: number) {
  const rand = seeded(seed);
  px(ctx, base, 0, 0, w, h);
  px(ctx, ink, 0, 2, w, 1);
  px(ctx, ink, 0, h - 3, w, 1);
  const len = 6 + Math.floor(rand() * 8);
  px(ctx, ink, Math.floor(w / 2), Math.floor((h - len) / 2), 1, len);
}

/** Soccer ball: white with black patches. */
export function paintBall(ctx: Ctx, w: number, h: number) {
  px(ctx, '#f4f4f2', 0, 0, w, h);
  for (let y = 2; y < h; y += 6) {
    for (let x = (y / 6) % 2 ? 4 : 0; x < w; x += 8) {
      px(ctx, '#1e1e1e', x + 1, y, 2, 1);
      px(ctx, '#1e1e1e', x, y + 1, 4, 2);
    }
  }
}

/** Leaves: greens with lighter veins. */
export function paintLeaves(ctx: Ctx, w: number, h: number) {
  paintGrain(ctx, w, h, '#3f7d3a', '#5a9e4c', '#2f6230');
  for (let x = 1; x < w; x += 4) px(ctx, '#78b660', x, 0, 1, h);
}

// --- trinkets --------------------------------------------------------------

/** A rough world map: longitude -180 to 180 left to right, north at the top. */
const WORLD = [
  '................................',
  '.....######..###...############.',
  '...#########.##..##############.',
  '....########.....#############..',
  '.....######.....##.###########..',
  '......####......######..####....',
  '........##.......#####...##.#...',
  '.........###.....######...#.##..',
  '..........####....####.......##.',
  '..........#####...####......###.',
  '...........###.....##.......###.',
  '...........##......#............',
  '...........#...................#',
  '................................',
  '.......########################.',
  '................................',
];

/** The globe for the New 7 Wonders: 32 by 16, sea and land. */
export function paintGlobe(ctx: Ctx, w: number, h: number) {
  px(ctx, '#2f6fa8', 0, 0, w, h);
  const rand = seeded(7);
  for (let i = 0; i < 24; i++) px(ctx, '#3d80bb', Math.floor(rand() * w), Math.floor(rand() * h));
  WORLD.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '#') px(ctx, y >= 14 ? '#eef3f5' : (x + y) % 3 ? '#5a9e4c' : '#4a8a3f', x, y);
    }),
  );
}

/** Fired clay with rows of armor plates, for the terracotta warrior. */
export function paintClay(ctx: Ctx, w: number, h: number) {
  paintGrain(ctx, w, h, '#b0734f', '#c08560', '#9a6242');
  for (let y = 3; y < h; y += 4) {
    px(ctx, '#94603f', 0, y, w, 1);
    for (let x = (y / 4) % 2 ? 1 : 3; x < w; x += 4) px(ctx, '#94603f', x, y - 3, 1, 3);
  }
}

/** Crack lines as random walks down from near the top, in pixels. */
export function crackPaths(seed: number, w: number, h: number, count: number) {
  const rand = seeded(seed);
  const paths: [number, number][][] = [];
  for (let i = 0; i < count; i++) {
    let x = Math.floor(2 + rand() * (w - 4));
    let y = Math.floor(rand() * h * 0.4);
    const path: [number, number][] = [[x, y]];
    for (let step = 0; step < h * 0.6; step++) {
      x = Math.min(w - 1, Math.max(0, x + Math.round(rand() * 2 - 1)));
      y += rand() < 0.75 ? 1 : 0;
      if (y >= h) break;
      path.push([x, y]);
    }
    paths.push(path);
  }
  return paths;
}

/** Draws the first `amount` (0 to 1) of every crack. */
export function paintCracks(ctx: Ctx, paths: [number, number][][], amount: number, color: string) {
  for (const path of paths) {
    const n = Math.round(path.length * amount);
    for (const [x, y] of path.slice(0, n)) px(ctx, color, x, y);
  }
}

/** A lucky cat's face: closed happy eyes, pink nose, whiskers. */
export function paintCatFace(ctx: Ctx, w: number, h: number) {
  px(ctx, '#f7f3ea', 0, 0, w, h);
  for (const x of [3, w - 6]) {
    px(ctx, '#2c2a24', x, 4, 3, 1);
    px(ctx, '#2c2a24', x - 1, 5);
    px(ctx, '#2c2a24', x + 3, 5);
  }
  px(ctx, '#f08aa0', w / 2 - 1, 7, 2, 1);
  px(ctx, '#2c2a24', w / 2 - 2, 9, 4, 1);
  for (const y of [7, 9]) {
    px(ctx, '#b9b6a8', 0, y, 3, 1);
    px(ctx, '#b9b6a8', w - 3, y, 3, 1);
  }
}

/** A work ID card: a colored band with the company name over a blank face. */
export function paintBadge(ctx: CanvasRenderingContext2D, w: number, h: number, name: string, color: string) {
  ctx.fillStyle = '#fbfbf8';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h * 0.34);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(h * 0.23)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, w / 2, h * 0.19, w - 2);
  // A little head and shoulders, then two lines standing in for text.
  ctx.fillStyle = '#9a9690';
  ctx.fillRect(w * 0.4, h * 0.42, w * 0.2, h * 0.14);
  ctx.fillRect(w * 0.28, h * 0.58, w * 0.44, h * 0.14);
  ctx.fillRect(w * 0.18, h * 0.79, w * 0.64, 2);
  ctx.fillRect(w * 0.3, h * 0.87, w * 0.4, 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
