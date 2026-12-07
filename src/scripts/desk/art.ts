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

/** A desktop: wallpaper, small link icons down the left, and the reader
 * pane docked on the right half (tabs, title, tiles, two text columns). */
export const paintMonitor: ScreenPainter = (ctx, w, h, p) => {
  desktop(ctx, w, h, ['#2b2d6e', '#7a3b69'], [
    ['#5b6ee1', 0.6, 0, 0.55],
    ['#c8553d', 0.1, 1, 0.5],
    ['#f2a65a', 0.85, 1.1, 0.5],
  ]);
  ['#8e8e96', '#62b5f5', '#ffffff', '#0a66c2', '#ffffff', '#2f8cf0'].forEach((color, i) => {
    const y = 20 + i * 40;
    tile(ctx, color, 10, y, 22);
    rect(ctx, 'rgba(255,255,255,0.9)', 9, y + 26, 24, 3);
  });
  const x = w / 2;
  const pw = w - x;
  rect(ctx, 'rgba(0,0,0,0.18)', x - 6, 12, 6, h);
  rect(ctx, p.bg, x, 12, pw, h - 12);
  rect(ctx, p.subtle, x, 12, pw, 14);
  rect(ctx, p.rule, x, 25, pw, 1);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(x + 12, 19, 4, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, p.text, x + 20, 18, 40, 3);
  rect(ctx, p.rule, pw + x - 78, 15, 70, 9);
  rect(ctx, p.bg, pw + x - 77, 16, 34, 7);
  const left = x + 14;
  const inner = pw - 28;
  rect(ctx, p.muted, left, 36, 70, 4);
  rect(ctx, p.text, left, 46, 110, 12);
  [0.92, 0.6].forEach((f, i) => rect(ctx, p.text, left, 66 + i * 9, inner * f, 5));
  [0.95, 0.9, 0.7].forEach((f, i) => rect(ctx, p.muted, left, 90 + i * 8, inner * f, 3));
  const tw = (inner - 15) / 4;
  for (let i = 0; i < 4; i++) {
    const tx = left + i * (tw + 5);
    outline(ctx, p.rule, tx, 120, tw, 26);
    rect(ctx, p.accent, tx + 5, 126, tw * 0.55, 7);
    rect(ctx, p.muted, tx + 5, 138, tw * 0.7, 3);
  }
  const cw = (inner - 12) / 2;
  for (let c = 0; c < 2; c++) {
    const cx = left + c * (cw + 12);
    rect(ctx, p.accent, cx, 158, 40, 4);
    for (let i = 0; i < 6; i++) rect(ctx, p.muted, cx, 168 + i * 8, cw * (i === 5 ? 0.5 : 0.94), 3);
  }
  rect(ctx, p.accent, left, 226, 60, 4);
  [0.95, 0.8].forEach((f, i) => rect(ctx, p.muted, left, 236 + i * 8, inner * f, 3));
};

/** An IDE, always dark, in the islands layout: a toolbar, tool strips,
 * and the tree and editor as rounded panels. Nothing is open yet. */
export const paintWork: ScreenPainter = (ctx, w, h) => {
  rect(ctx, '#141517', 0, 0, w, h);
  glow(ctx, 'rgba(120,70,170,0.45)', 0, 0, w * 0.3);
  ['#4a4c51', '#4a4c51', '#4a4c51'].forEach((color, i) => rect(ctx, color, 8 + i * 9, 6, 5, 5));
  tile(ctx, '#b05ac8', 42, 4, 9);
  rect(ctx, '#dfe1e5', 55, 7, 20, 3);
  rect(ctx, '#dfe1e5', 84, 7, 18, 3);
  rect(ctx, '#5fb865', w - 46, 5, 6, 7);
  rect(ctx, '#8c9099', w - 32, 6, 6, 6);
  rect(ctx, '#8c9099', w - 18, 6, 6, 6);
  const top = 17;
  const bottom = h - 11;
  [26, 40, 54].forEach((y, i) => rect(ctx, i ? '#8c9099' : '#dfe1e5', 6, y, 7, 6));
  [bottom - 36, bottom - 22, bottom - 8].forEach((y) => rect(ctx, '#8c9099', 6, y, 7, 6));
  rect(ctx, '#8c9099', w - 13, 26, 7, 6);
  rect(ctx, '#8c9099', w - 13, 40, 7, 6);
  const panel = (x: number, pw: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, top, pw, bottom - top, 5);
    ctx.fill();
  };
  const treeW = w * 0.3;
  panel(19, treeW, '#1e1f22');
  panel(23 + treeW, w - treeW - 42, '#191a1c');
  rect(ctx, '#dfe1e5', 26, top + 7, 28, 3);
  rect(ctx, '#2b2d30', 23, top + 16, treeW - 8, 10);
  rect(ctx, '#dfe1e5', 30, top + 19, 22, 4);
  rect(ctx, '#8c9099', 56, top + 19, 40, 4);
  [0, 1, 2].forEach((i) => {
    const y = top + 32 + i * 11;
    rect(ctx, i === 0 ? '#8c9099' : '#548af7', 32, y, 8, 6);
    rect(ctx, '#dfe1e5', 44, y + 1, [20, 34, 52][i], 4);
  });
  rect(ctx, '#8c9099', 26, top + 68, 50, 4);
  rect(ctx, '#8c9099', 26, top + 79, 64, 4);
  const cx = 23 + treeW + (w - treeW - 42) / 2;
  [0, 1, 2, 3].forEach((i) => {
    const y = h * 0.4 + i * 12;
    rect(ctx, '#5a5d63', cx - 52, y, 44, 4);
    rect(ctx, '#3f5f9a', cx + 4, y, 28, 4);
  });
  rect(ctx, '#8c9099', 8, h - 7, 60, 3);
  rect(ctx, '#8c9099', w - 70, h - 7, 62, 3);
};

/** A busy personal desktop: notes, photos, music and a mines game. */
export const paintPersonal: ScreenPainter = (ctx, w, h, p) => {
  desktop(ctx, w, h, ['#123a4a', '#2a2350'], [
    ['#2aa198', 0.2, 0, 0.5],
    ['#e07a5f', 0.9, 0.9, 0.5],
    ['#3d5a80', 0.5, 1.1, 0.5],
  ]);
  // me.txt: a yellow legal pad with an avatar and a list of stats.
  const nw = w * 0.36;
  const nh = h * 0.4;
  rect(ctx, '#fffbea', 18, 26, nw, nh);
  rect(ctx, '#f7d54a', 18, 26, nw, 14);
  outline(ctx, '#e2bd2c', 18, 26, nw, nh);
  for (let y = 52; y < 26 + nh - 4; y += 9) rect(ctx, '#d9e4ef', 19, y, nw - 2, 1);
  rect(ctx, '#f0a3a3', 27, 41, 1, nh - 16);
  rect(ctx, '#2c2a24', 33, 46, 18, 18);
  rect(ctx, '#f7d54a', 35, 48, 14, 7);
  rect(ctx, '#e07a5f', 35, 55, 14, 7);
  rect(ctx, '#2c2a24', 57, 49, 40, 6);
  rect(ctx, '#8a826c', 57, 59, 30, 2);
  for (let i = 0; i < 5; i++) {
    const y = 72 + i * 9;
    rect(ctx, '#8a826c', 33, y, 14, 3);
    rect(ctx, '#2c2a24', 52, y, nw * [0.5, 0.62, 0.45, 0.55, 0.4][i], 3);
  }
  // Photos
  appWindow(ctx, p, w * 0.42, 22, w * 0.25, h * 0.62);
  rect(ctx, '#c8a682', w * 0.42 + 8, 44, w * 0.25 - 16, h * 0.62 - 44);
  rect(ctx, '#8a4a2e', w * 0.42 + 22, 90, 50, 40);
  rect(ctx, '#eadbbd', w * 0.42 + 54, 112, 40, 30);
  // Mines
  const mx = w * 0.72;
  const mw = w * 0.24;
  const cell = (mw - 16) / 5;
  appWindow(ctx, p, mx, h * 0.3, mw, 22 + cell * 5 + 8);
  for (let i = 0; i < 25; i++) {
    const open = [2, 3, 7, 8, 12, 13, 14].includes(i);
    rect(ctx, open ? p.subtle : p.rule, mx + 8 + (i % 5) * cell, h * 0.3 + 22 + Math.floor(i / 5) * cell, cell - 2, cell - 2);
  }
  // Dock
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 68, h - 36, 136, 30, 9);
  ctx.fill();
  ['#f7d54a', '#7cc4f5', '#a45ee5', '#4a4d57'].forEach((color, i) => tile(ctx, color, w / 2 - 60 + i * 32, h - 32, 22));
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
