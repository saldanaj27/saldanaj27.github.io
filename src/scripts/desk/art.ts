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

/** Left half: a desktop with icons. Right half: the "about" window. */
export const paintMonitor: ScreenPainter = (ctx, w, h, p) => {
  rect(ctx, p.subtle, 0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = 34 + (i % 2) * 92;
    const y = 30 + Math.floor(i / 2) * 82;
    rect(ctx, i % 3 === 0 ? p.accent : p.muted, x, y, 40, 40);
    rect(ctx, p.text, x - 4, y + 48, 48, 5);
  }
  const x = w * 0.42;
  appWindow(ctx, p, x, 22, w - x - 22, h - 44);
  rect(ctx, p.muted, x + 18, 52, 80, 5);
  rect(ctx, p.text, x + 18, 68, 150, 14);
  [0.8, 0.72, 0.5].forEach((f, i) => rect(ctx, p.muted, x + 18, 98 + i * 13, (w - x - 58) * f, 5));
  const tw = (w - x - 58 - 12) / 2;
  for (let i = 0; i < 4; i++) {
    const tx = x + 18 + (i % 2) * (tw + 12);
    const ty = 150 + Math.floor(i / 2) * 58;
    outline(ctx, p.rule, tx, ty, tw, 46);
    rect(ctx, p.accent, tx + 8, ty + 10, tw * 0.45, 12);
    rect(ctx, p.muted, tx + 8, ty + 30, tw * 0.7, 4);
  }
};

/** An editor: project list in the sidebar, the open project beside it. */
export const paintWork: ScreenPainter = (ctx, w, h, p) => {
  rect(ctx, p.subtle, 0, 0, w * 0.28, h);
  rect(ctx, p.rule, w * 0.28, 0, 2, h);
  rect(ctx, p.muted, 18, 24, 60, 5);
  [0, 1, 2].forEach((i) => {
    if (i === 0) rect(ctx, p.bg, 8, 44, w * 0.28 - 16, 26);
    rect(ctx, i === 0 ? p.accent : p.text, 18, 54 + i * 34, w * 0.16, 7);
  });
  const x = w * 0.28 + 30;
  rect(ctx, p.text, x, 34, w * 0.34, 15);
  [0.9, 0.84, 0.88, 0.5].forEach((f, i) => rect(ctx, p.muted, x, 74 + i * 16, (w - x - 30) * f, 6));
  outline(ctx, p.rule, x, 160, (w - x - 30) * 0.5, 60);
  rect(ctx, p.accent, x + 12, 174, 70, 14);
  rect(ctx, p.muted, x + 12, 198, 100, 5);
};

/** A busy personal desktop: notes, photos, music and a mines game. */
export const paintPersonal: ScreenPainter = (ctx, w, h, p) => {
  rect(ctx, p.subtle, 0, 0, w, h);
  // About
  appWindow(ctx, p, 18, 18, w * 0.46, h * 0.5);
  [0.8, 0.7, 0.78, 0.45].forEach((f, i) => rect(ctx, p.text, 30, 46 + i * 15, w * 0.46 * f - 16, 6));
  // Photos
  appWindow(ctx, p, w * 0.5, 34, w * 0.44, h * 0.54);
  rect(ctx, '#c8a682', w * 0.5 + 10, 58, w * 0.44 - 20, h * 0.54 - 34);
  rect(ctx, '#8a4a2e', w * 0.5 + 44, 96, 70, 46);
  rect(ctx, '#eadbbd', w * 0.5 + 90, 118, 56, 36);
  // Music
  appWindow(ctx, p, 40, h * 0.6, w * 0.4, h * 0.3);
  [16, 30, 22, 36, 12, 26].forEach((bh, i) => rect(ctx, p.accent, 54 + i * 12, h * 0.6 + 66 - bh, 7, bh));
  rect(ctx, p.text, 136, h * 0.6 + 38, 60, 6);
  // Mines
  appWindow(ctx, p, w * 0.58, h * 0.5, w * 0.32, h * 0.44);
  for (let i = 0; i < 25; i++) {
    const open = [2, 3, 7, 8, 12, 13, 14].includes(i);
    rect(ctx, open ? p.subtle : p.rule, w * 0.58 + 14 + (i % 5) * 24, h * 0.5 + 24 + Math.floor(i / 5) * 21, 20, 17);
  }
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
