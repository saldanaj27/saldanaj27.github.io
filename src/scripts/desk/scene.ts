// Low-poly models for the desk homepage (design/DESK-PLAN.md). Everything is
// built from three.js primitives, so there are no downloaded assets to
// license or load. Interaction lives in ./index.ts.
import * as THREE from 'three';

export type V3 = [number, number, number];

/** Site colors, read from the CSS custom properties in global.css. */
export type Palette = {
  bg: string;
  subtle: string;
  text: string;
  muted: string;
  rule: string;
  accent: string;
};

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, p: Palette) => void;

/** A display the camera can zoom into. `anchor` sits on the glass. */
export type Screen = {
  anchor: THREE.Mesh;
  width: number;
  height: number;
  repaint: (p: Palette) => void;
};

/** Height of the desk surface. Units are roughly meters. */
export const T = 0.74;
export const CHIP_HEIGHT = 0.006;
/** How much of the window the blind covers when rolled up. */
export const BLIND_REST = 0.04;

const CARDINAL = 0x990000;
const GOLD = 0xffcc00;

// --- building blocks -----------------------------------------------------

function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: number, pos: V3) {
  const m = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  m.position.set(...pos);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function box(parent: THREE.Object3D, size: V3, pos: V3, color: number) {
  return mesh(parent, new THREE.BoxGeometry(...size), color, pos);
}

function cyl(
  parent: THREE.Object3D,
  radius: number,
  height: number,
  pos: V3,
  color: number,
  segments = 12,
) {
  return mesh(parent, new THREE.CylinderGeometry(radius, radius, height, segments), color, pos);
}

/** Unlit shape: keeps its color whether the room lights are on or off. */
function flat(parent: THREE.Object3D, size: V3, pos: V3, color: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color }));
  m.position.set(...pos);
  parent.add(m);
  return m;
}

/** A group placed in the scene. Give it an id to make it clickable. */
function group(parent: THREE.Object3D, pos: V3, rotY = 0, id?: string) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.y = rotY;
  if (id) g.userData.id = id;
  parent.add(g);
  return g;
}

/** Invisible box that makes a small object easier to hit. */
function hitArea(parent: THREE.Object3D, size: V3, pos: V3) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  m.position.set(...pos);
  parent.add(m);
}

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { ctx: canvas.getContext('2d')!, texture };
}

/** Gold lettering on a transparent patch, for the jacket and jerseys. */
function lettering(
  parent: THREE.Object3D,
  size: [number, number],
  pixels: [number, number],
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const { ctx, texture } = canvasTexture(...pixels);
  ctx.fillStyle = '#ffcc00';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  draw(ctx);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  parent.add(m);
  return m;
}

// --- screens -------------------------------------------------------------
// The displays show our own drawings, sketched in the site palette: a hint
// of what each screen opens, never a copy of a real screen.

function bar(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

const paintMonitor: Painter = (ctx, w, h, p) => {
  const half = w / 2;
  bar(ctx, p.rule, half - 1, 0, 2, h);
  // Left window: the intro.
  bar(ctx, p.muted, 28, 30, 70, 7);
  [0.78, 0.7, 0.42].forEach((f, i) => bar(ctx, p.text, 28, 58 + i * 26, (half - 56) * f, 13));
  [0.8, 0.74, 0.5].forEach((f, i) => bar(ctx, p.muted, 28, 160 + i * 16, (half - 56) * f, 6));
  // Right window: the metric tiles.
  const tw = (half - 72) / 2;
  const th = (h - 84) / 2;
  for (let i = 0; i < 4; i++) {
    const x = half + 28 + (i % 2) * (tw + 16);
    const y = 30 + Math.floor(i / 2) * (th + 24);
    ctx.strokeStyle = p.rule;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, tw, th);
    bar(ctx, p.accent, x + 12, y + 16, tw * 0.5, 18);
    bar(ctx, p.muted, x + 12, y + 46, tw * 0.7, 6);
  }
};

const paintWork: Painter = (ctx, w, h, p) => {
  bar(ctx, p.subtle, 0, 0, w, 34);
  bar(ctx, p.muted, 22, 14, 90, 7);
  const cw = (w - 44 - 28) / 3;
  for (let i = 0; i < 3; i++) {
    const x = 22 + i * (cw + 14);
    ctx.strokeStyle = p.rule;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 58, cw, h - 86);
    bar(ctx, p.text, x + 12, 76, cw * 0.6, 12);
    [0.8, 0.72, 0.8, 0.45].forEach((f, j) => bar(ctx, p.muted, x + 12, 104 + j * 15, (cw - 24) * f, 6));
  }
};

const paintPersonal: Painter = (ctx, w, h, p) => {
  bar(ctx, p.muted, 28, 30, 90, 7);
  [0.84, 0.78, 0.82, 0.5].forEach((f, i) => bar(ctx, p.text, 28, 58 + i * 22, (w - 56) * f, 9));
  // What I'm listening to.
  bar(ctx, p.rule, 28, h - 92, w - 56, 2);
  [18, 34, 24, 40, 14, 30].forEach((bh, i) => bar(ctx, p.accent, 28 + i * 13, h - 30 - bh, 8, bh));
  bar(ctx, p.text, 124, h - 62, w * 0.34, 9);
  bar(ctx, p.muted, 124, h - 42, w * 0.22, 6);
};

function display(parent: THREE.Object3D, width: number, height: number, pos: V3, paint: Painter): Screen {
  const pw = 512;
  const ph = Math.round((pw * height) / width);
  const { ctx, texture } = canvasTexture(pw, ph);
  const anchor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  anchor.position.set(...pos);
  parent.add(anchor);
  const repaint = (p: Palette) => {
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, pw, ph);
    paint(ctx, pw, ph, p);
    texture.needsUpdate = true;
  };
  return { anchor, width, height, repaint };
}

// --- models --------------------------------------------------------------

/** Base with keys and trackpad, and a screen hinged at the back edge. */
function laptop(parent: THREE.Object3D, width: number, depth: number, body: number, paint: Painter) {
  const g = new THREE.Group();
  box(g, [width, 0.015, depth], [0, 0.0075, 0], body);
  box(g, [width * 0.86, 0.002, depth * 0.44], [0, 0.016, -depth * 0.14], 0x1c1c1f);
  box(g, [width * 0.32, 0.001, depth * 0.3], [0, 0.0155, depth * 0.3], body).material.color.offsetHSL(0, 0, 0.05);
  const lid = new THREE.Group();
  lid.position.set(0, 0.015, -depth / 2);
  lid.rotation.x = -0.3;
  const height = depth * 0.95;
  box(lid, [width, height, 0.01], [0, height / 2, 0], body);
  const screen = display(lid, width * 0.94, height * 0.9, [0, height / 2, 0.0056], paint);
  g.add(lid);
  parent.add(g);
  return { body: g, screen };
}

/**
 * A dog curled up asleep, head toward +x. Returns the part that rises and
 * falls with its breathing and the jersey it wears on game day.
 */
function dog(parent: THREE.Object3D, pos: V3, rotY: number, size: number, coat: number, ears: number) {
  const g = group(parent, pos, rotY);
  g.scale.setScalar(size);

  const torso = new THREE.Group();
  g.add(torso);
  const body = mesh(torso, new THREE.CapsuleGeometry(0.1, 0.12, 2, 8).rotateZ(Math.PI / 2), coat, [0, 0.075, 0]);
  body.scale.y = 0.8;
  // Haunch, tucked in at the back.
  mesh(torso, new THREE.IcosahedronGeometry(0.085, 0), coat, [-0.12, 0.07, 0.035]).scale.y = 0.8;

  // Cardinal mesh jersey with gold trim, "TROJANS" arched over "80".
  const jersey = new THREE.Group();
  mesh(jersey, new THREE.CylinderGeometry(0.108, 0.108, 0.12, 12).rotateZ(Math.PI / 2), CARDINAL, [0.01, 0.075, 0]).scale.y = 0.8;
  for (const x of [-0.05, 0.07]) {
    mesh(jersey, new THREE.CylinderGeometry(0.11, 0.11, 0.012, 12).rotateZ(Math.PI / 2), GOLD, [x, 0.075, 0]).scale.y = 0.8;
  }
  const back = new THREE.Group();
  back.position.set(0.01, 0.164, 0);
  back.rotation.y = -Math.PI / 2;
  lettering(back, [0.1, 0.088], [256, 224], (ctx) => {
    ctx.font = 'bold 44px Arial, Helvetica, sans-serif';
    [...'TROJANS'].forEach((letter, i) => {
      const angle = (i - 3) * 0.13;
      ctx.save();
      ctx.translate(128 + Math.sin(angle) * 260, 310 - Math.cos(angle) * 260);
      ctx.rotate(angle);
      ctx.fillText(letter, 0, 0);
      ctx.restore();
    });
    ctx.font = 'bold 120px Arial, Helvetica, sans-serif';
    ctx.fillText('80', 128, 150);
  }).rotation.x = -Math.PI / 2;
  jersey.add(back);
  jersey.visible = false;
  torso.add(jersey);

  // Head resting on the front paws, ears flopped to the sides.
  mesh(g, new THREE.IcosahedronGeometry(0.08, 0), coat, [0.17, 0.085, 0.01]);
  box(g, [0.075, 0.05, 0.06], [0.25, 0.062, 0.01], coat);
  box(g, [0.016, 0.02, 0.026], [0.292, 0.072, 0.01], 0x2a2422);
  for (const side of [-1, 1]) {
    box(g, [0.05, 0.085, 0.022], [0.16, 0.08, 0.01 + side * 0.078], ears).rotation.x = -side * 0.35;
    box(g, [0.1, 0.03, 0.04], [0.21, 0.015, 0.01 + side * 0.05], coat);
  }
  box(g, [0.11, 0.03, 0.03], [-0.19, 0.03, 0.09], coat).rotation.y = 0.9;

  return { torso, jersey };
}

/** Pullover windbreaker on a wall hook: cardinal with gold piping. */
function buildJacket(scene: THREE.Scene) {
  const jacket = group(scene, [1.1, 1.05, -0.44], 0, 'jacket');
  box(jacket, [0.04, 0.03, 0.05], [0, 0.31, 0.025], 0xc4c6c8);
  box(jacket, [0.42, 0.5, 0.05], [0, -0.03, 0.035], CARDINAL);
  box(jacket, [0.2, 0.07, 0.06], [0, 0.25, 0.037], CARDINAL);
  box(jacket, [0.2, 0.012, 0.064], [0, 0.288, 0.037], GOLD);
  box(jacket, [0.008, 0.17, 0.054], [0, 0.13, 0.035], 0x5c0000);
  for (const side of [-1, 1]) {
    box(jacket, [0.15, 0.012, 0.054], [side * 0.135, 0.222, 0.035], GOLD);
    const sleeve = new THREE.Group();
    sleeve.position.set(side * 0.21, 0.2, 0.033);
    sleeve.rotation.z = side * 0.2;
    box(sleeve, [0.13, 0.44, 0.045], [side * 0.065, -0.2, 0], CARDINAL);
    box(sleeve, [0.012, 0.44, 0.048], [side * 0.126, -0.2, 0], GOLD);
    if (side === 1) {
      // "TROJANS" in small gold letters, reading down the sleeve.
      lettering(sleeve, [0.03, 0.16], [64, 320], (ctx) => {
        ctx.translate(32, 160);
        ctx.rotate(Math.PI / 2);
        ctx.font = 'bold 40px Arial, Helvetica, sans-serif';
        ctx.fillText('TROJANS', 0, 0);
      }).position.set(0.06, -0.22, 0.024);
    }
    jacket.add(sleeve);
  }
  jacket.visible = false;
  return jacket;
}

/**
 * One window, two cities. It shows New York until the blind is pulled, which
 * swaps the view to Los Angeles (see the blind animation in ./index.ts).
 */
function buildWindow(scene: THREE.Scene) {
  const win = group(scene, [-1.2, 1.04, -0.44], 0, 'window');
  const ground = -0.3;
  const city = () => {
    const g = new THREE.Group();
    win.add(g);
    return g;
  };
  const tower = (g: THREE.Group, x: number, w: number, h: number, color: number) =>
    flat(g, [w, h, 0.004], [x, ground + h / 2, 0.02], color);

  // New York: tall, dense, blue sky.
  const ny = city();
  const nySky = flat(ny, [0.74, 0.6, 0.004], [0, 0, 0.012], 0x9cc4e4);
  const skyline: V3[] = [
    [-0.31, 0.06, 0.25],
    [-0.25, 0.05, 0.36],
    [-0.19, 0.07, 0.28],
    [-0.11, 0.06, 0.42],
    [-0.04, 0.05, 0.48],
    [0.03, 0.07, 0.33],
    [0.1, 0.05, 0.4],
    [0.16, 0.06, 0.26],
    [0.23, 0.06, 0.37],
    [0.3, 0.06, 0.22],
  ];
  skyline.forEach(([x, w, h], i) => tower(ny, x, w, h, i % 2 ? 0x2d3748 : 0x4a5568));
  flat(ny, [0.012, 0.08, 0.004], [-0.04, ground + 0.52, 0.02], 0x4a5568);

  // Los Angeles: low skyline, palms, sunset.
  const la = city();
  const laSky = flat(la, [0.74, 0.6, 0.004], [0, 0, 0.012], 0xf4b183);
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(0.06, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe08a }),
  );
  sun.position.set(0.2, 0.1, 0.016);
  la.add(sun);
  flat(la, [0.74, 0.07, 0.004], [0, ground + 0.035, 0.018], 0x8b6f5a);
  tower(la, -0.07, 0.05, 0.14, 0x4b3d5c);
  tower(la, -0.02, 0.05, 0.2, 0x5b4b6b);
  tower(la, 0.03, 0.045, 0.28, 0x4b3d5c);
  tower(la, 0.08, 0.05, 0.18, 0x5b4b6b);
  tower(la, 0.13, 0.04, 0.13, 0x4b3d5c);
  for (const [x, h] of [
    [-0.29, 0.34],
    [-0.21, 0.26],
    [0.3, 0.3],
  ]) {
    flat(la, [0.012, h, 0.004], [x, ground + h / 2, 0.022], 0x3d2f2a);
    flat(la, [0.09, 0.03, 0.004], [x, ground + h, 0.022], 0x2f4a36);
  }
  la.visible = false;

  // Blind, rolled up at the top. Its geometry hangs from the top edge so
  // scaling it in y pulls it down over the glass.
  const blind = box(win, [0.74, 0.6, 0.006], [0, 0.3, 0.03], 0xe9e4d8);
  blind.geometry.translate(0, -0.3, 0);
  blind.scale.y = BLIND_REST;

  const frame = 0xf4f4f2;
  box(win, [0.8, 0.04, 0.05], [0, 0.32, 0.035], frame);
  box(win, [0.86, 0.04, 0.07], [0, -0.32, 0.045], frame);
  box(win, [0.04, 0.68, 0.05], [-0.39, 0, 0.035], frame);
  box(win, [0.04, 0.68, 0.05], [0.39, 0, 0.035], frame);

  /** Night falls outside when the room lights go off. */
  const setNight = (night: boolean) => {
    nySky.material.color.set(night ? 0x1b2a4a : 0x9cc4e4);
    laSky.material.color.set(night ? 0x3a2a55 : 0xf4b183);
    sun.material.color.set(night ? 0xe8e6f0 : 0xffe08a);
  };

  return { cities: [ny, la], blind, setNight };
}

export function buildRoom(scene: THREE.Scene) {
  const screens = new Map<string, Screen>();

  // Room shell: gray-green wall, dark carpet, white baseboard.
  box(scene, [3.1, 0.02, 1.7], [-0.1, -0.01, 0.4], 0x3b3c42).castShadow = false;
  box(scene, [3.1, 1.6, 0.02], [-0.1, 0.8, -0.45], 0xb7bcae).castShadow = false;
  box(scene, [3.1, 0.07, 0.012], [-0.1, 0.035, -0.434], 0xe9e7e1);
  const { cities, blind, setNight } = buildWindow(scene);

  // Standing desk: top, crossbar, two columns on long feet.
  box(scene, [1.5, 0.03, 0.75], [0, T - 0.015, 0], 0xf1efea);
  box(scene, [1.2, 0.04, 0.06], [0, T - 0.05, 0], 0xdddbd6);
  for (const x of [-0.6, 0.6]) {
    box(scene, [0.07, T - 0.055, 0.08], [x, (T - 0.055) / 2 + 0.025, 0], 0xe6e4df);
    box(scene, [0.08, 0.025, 0.64], [x, 0.0125, 0], 0xe6e4df);
  }

  // Work laptop, raised on a silver stand, angled inward.
  const work = group(scene, [-0.5, T, -0.1], 0.35, 'work');
  box(work, [0.26, 0.008, 0.22], [0, 0.004, 0], 0xc4c6c8);
  for (const x of [-0.11, 0.11]) {
    box(work, [0.018, 0.105, 0.018], [x, 0.0525, 0.09], 0xc4c6c8);
    box(work, [0.018, 0.14, 0.018], [x, 0.07, -0.09], 0xc4c6c8);
  }
  const workLaptop = laptop(work, 0.36, 0.25, 0x8d8f93, paintWork);
  workLaptop.body.position.y = 0.125;
  workLaptop.body.rotation.x = 0.14;
  screens.set('work', workLaptop.screen);

  // Monitor, split into two windows.
  const monitor = group(scene, [0.03, T, -0.22], 0, 'monitor');
  box(monitor, [0.24, 0.012, 0.17], [0, 0.006, 0], 0x1c1c1f);
  box(monitor, [0.045, 0.2, 0.035], [0, 0.11, -0.03], 0x1c1c1f);
  box(monitor, [0.62, 0.37, 0.025], [0, 0.33, 0], 0x1c1c1f);
  screens.set('monitor', display(monitor, 0.59, 0.335, [0, 0.335, 0.0131], paintMonitor));

  // Personal laptop, flat on the desk, angled inward.
  const personal = group(scene, [0.55, T, 0], -0.35, 'personal');
  screens.set('personal', laptop(personal, 0.31, 0.21, 0x2c2b33, paintPersonal).screen);

  // Controller: body, two grips, two sticks.
  const controller = group(scene, [0.29, T, -0.02], 0.25, 'controller');
  box(controller, [0.11, 0.032, 0.062], [0, 0.03, 0], 0x18181b);
  for (const x of [-0.05, 0.05]) {
    cyl(controller, 0.021, 0.075, [x, 0.024, 0.03], 0x18181b, 8).rotation.x = Math.PI / 2 - 0.35;
    cyl(controller, 0.009, 0.012, [x * 0.5, 0.052, -0.004], 0x2e2e33, 8);
  }
  hitArea(controller, [0.19, 0.08, 0.15], [0, 0.04, 0.01]);

  // Pen cup behind the controller.
  cyl(scene, 0.038, 0.1, [0.31, T + 0.05, -0.24], 0x6d7f8c, 10);
  const pens = [0x2b4fa8, 0xa8541f, 0x2f4a36, 0xe6c84a];
  pens.forEach((color, i) => {
    const pen = cyl(scene, 0.004, 0.15, [0.295 + i * 0.011, T + 0.1, -0.245 + (i % 2) * 0.014], color, 6);
    pen.rotation.z = 0.18 - i * 0.12;
  });

  // Coffee and banana.
  const coffee = group(scene, [-0.13, T, 0], 0, 'coffee');
  cyl(coffee, 0.042, 0.085, [0, 0.0425, 0], 0xf0eeea);
  cyl(coffee, 0.036, 0.002, [0, 0.086, 0], 0x3b2a20);
  mesh(coffee, new THREE.TorusGeometry(0.024, 0.007, 5, 8, Math.PI).rotateZ(Math.PI / 2), 0xf0eeea, [-0.042, 0.045, 0]);
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.05, 0.018, 0.1),
    new THREE.Vector3(0.14, 0.018, 0.16),
    new THREE.Vector3(0.23, 0.018, 0.09),
  );
  mesh(coffee, new THREE.TubeGeometry(curve, 6, 0.017, 6), 0xe6c84a, [0, 0, 0]);
  box(coffee, [0.016, 0.012, 0.012], [0.045, 0.02, 0.097], 0x5a4a2a);
  hitArea(coffee, [0.2, 0.05, 0.1], [0.14, 0.025, 0.12]);

  // Gum, keyboard, mouse pad with wrist rest, mouse.
  box(scene, [0.08, 0.015, 0.05], [0.2, T + 0.0075, 0.12], 0xc9dbe0);
  box(scene, [0.28, 0.01, 0.11], [0, T + 0.005, 0.25], 0xfafafa);
  for (let row = 0; row < 4; row++) {
    box(scene, [0.262, 0.004, 0.019], [0, T + 0.012, 0.214 + row * 0.024], 0xe6e6e2);
  }
  cyl(scene, 0.12, 0.006, [0.43, T + 0.003, 0.25], 0x141416, 16).scale.z = 1.3;
  mesh(scene, new THREE.SphereGeometry(0.05, 8, 5), 0x1b1b1e, [0.43, T + 0.006, 0.36]).scale.set(1.5, 0.3, 0.55);
  mesh(scene, new THREE.SphereGeometry(0.03, 8, 6), 0xfafafa, [0.47, T + 0.016, 0.26]).scale.set(1, 0.5, 1.7);

  // Poker chips on the pad, kept as one stack until they are shuffled.
  const chipGroup = group(scene, [0.37, T + 0.006, 0.17], 0, 'chips');
  const chips: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    chips.push(cyl(chipGroup, 0.022, CHIP_HEIGHT, [0, 0, 0], i < 3 ? 0x2b4fa8 : 0xf5f5f5));
  }
  hitArea(chipGroup, [0.13, 0.07, 0.08], [0, 0.035, 0]);

  // Round shaggy bed beside the desk. Coco is larger, reddish brown with
  // gray ears. Rambi is smaller and cream.
  const dogs = group(scene, [-1.14, 0, 0.22], 0.3, 'dogs');
  cyl(dogs, 0.36, 0.07, [0, 0.035, 0], 0xc8a682, 14);
  mesh(dogs, new THREE.TorusGeometry(0.32, 0.075, 6, 14).rotateX(Math.PI / 2), 0xbb9870, [0, 0.075, 0]);
  const coco = dog(dogs, [-0.06, 0.07, -0.1], 0.15, 1.15, 0x8a4a2e, 0x7d7873);
  const rambi = dog(dogs, [0.02, 0.07, 0.14], -0.3, 0.85, 0xeadbbd, 0xd2bf99);

  // Light switch on the wall, wired to the site's light and dark themes.
  const lightSwitch = group(scene, [-0.52, 1.32, -0.44], 0, 'switch');
  box(lightSwitch, [0.08, 0.12, 0.015], [0, 0, 0.0075], 0xf4f4f2);
  const toggle = box(lightSwitch, [0.025, 0.04, 0.02], [0, 0.015, 0.02], 0xd6d3cc);
  hitArea(lightSwitch, [0.14, 0.18, 0.04], [0, 0, 0.02]);

  // Game day button on the wall. It brings out the jacket and the jerseys.
  const gameday = group(scene, [0.6, 1.3, -0.44], 0, 'gameday');
  box(gameday, [0.16, 0.16, 0.02], [0, 0, 0.01], 0xe6e4df);
  const cap = cyl(gameday, 0.05, 0.03, [0, 0, 0.035], 0x8c8c8c);
  cap.rotation.x = Math.PI / 2;

  return {
    screens,
    chips,
    cap,
    gameDayItems: [buildJacket(scene), coco.jersey, rambi.jersey] as THREE.Object3D[],
    breathers: [coco.torso, rambi.torso],
    cities,
    blind,
    setNight,
    toggle,
  };
}
