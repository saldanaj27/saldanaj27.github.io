// Low-poly models for the desk homepage (design/DESK-PLAN.md). Everything is
// built from three.js primitives and canvas drawings (./art.ts), so there
// are no downloaded assets to license or load. Interaction is in ./index.ts.
import * as THREE from 'three';
import {
  JACKET_OUTLINE,
  JACKET_SPAN,
  KEY_UNIT,
  KEYBOARD_UNITS,
  paintCity,
  paintCoffeeTop,
  paintDogJersey,
  paintFur,
  paintGrain,
  paintKeyboard,
  paintMugWall,
  paintPeel,
  paintSpill,
  paintJacket,
  paintMonitor,
  paintPersonal,
  paintWork,
  seeded,
  type Palette,
  type ScreenPainter,
} from './art';

export type V3 = [number, number, number];

/** A display the camera can zoom into. `anchor` sits on the glass. */
export type Screen = {
  anchor: THREE.Mesh;
  width: number;
  height: number;
  repaint: (p: Palette) => void;
};

/** Height of the desk surface. Units are roughly meters. */
export const T = 0.74;
export const CHIP_HEIGHT = 0.008;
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

function cyl(parent: THREE.Object3D, radius: number, height: number, pos: V3, color: number, segments = 12) {
  return mesh(parent, new THREE.CylinderGeometry(radius, radius, height, segments), color, pos);
}

/** A low-poly ball, stretched to `scale`. */
function blob(parent: THREE.Object3D, scale: V3, pos: V3, color: number, detail = 0) {
  const m = mesh(parent, new THREE.IcosahedronGeometry(1, detail), color, pos);
  m.scale.set(...scale);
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
  texture.anisotropy = 4;
  return { ctx: canvas.getContext('2d')!, texture };
}

/** A small texture drawn a pixel at a time and shown unsmoothed (style A). */
function pixelTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const { ctx, texture } = canvasTexture(width, height);
  draw(ctx);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = 1;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** A mesh with a texture, shaded flat like the rest. */
function textured(parent: THREE.Object3D, geometry: THREE.BufferGeometry, map: THREE.Texture, pos: V3, extra: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map, flatShading: true, ...extra }));
  m.position.set(...pos);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// --- screens -------------------------------------------------------------

function display(parent: THREE.Object3D, width: number, height: number, pos: V3, paint: ScreenPainter): Screen {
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

type LaptopColors = { body: number; edge: number; well: string; key: string; ink: string; pad: number };

/**
 * Base with a keyboard and trackpad, and a screen hinged at the back edge.
 * The keyboard is one texture laid out like a laptop's (see paintKeyboard).
 * The black bezel, darker keyboard tray and lighter trackpad keep the parts
 * apart at a glance.
 */
function laptop(parent: THREE.Object3D, width: number, depth: number, colors: LaptopColors, paint: ScreenPainter) {
  const g = new THREE.Group();
  box(g, [width, 0.015, depth], [0, 0.0075, 0], colors.body);
  // A darker band round the base's edge.
  box(g, [width + 0.002, 0.004, depth + 0.002], [0, 0.002, 0], colors.edge).castShadow = false;
  const kw = width * 0.9;
  const kd = (kw * KEYBOARD_UNITS.h) / KEYBOARD_UNITS.w;
  const keys = pixelTexture(KEYBOARD_UNITS.w * KEY_UNIT, Math.ceil(KEYBOARD_UNITS.h * KEY_UNIT), (ctx) =>
    paintKeyboard(ctx, colors.well, colors.key, colors.ink),
  );
  const keyboard = textured(g, new THREE.PlaneGeometry(kw, kd), keys, [0, 0.0153, -depth / 2 + kd / 2 + depth * 0.05]);
  keyboard.rotation.x = -Math.PI / 2;
  keyboard.castShadow = false;
  const padD = depth - kd - depth * 0.14;
  box(g, [width * 0.4, 0.001, padD], [0, 0.0155, depth / 2 - padD / 2 - depth * 0.04], colors.pad).castShadow = false;
  const lid = new THREE.Group();
  lid.position.set(0, 0.015, -depth / 2);
  lid.rotation.x = -0.3;
  const height = depth * 0.95;
  box(lid, [width, height, 0.01], [0, height / 2, 0], colors.body);
  box(lid, [width * 0.98, height * 0.97, 0.002], [0, height / 2, 0.0052], 0x0d0d0f).castShadow = false;
  const screen = display(lid, width * 0.92, height * 0.86, [0, height / 2 + height * 0.01, 0.0064], paint);
  g.add(lid);
  parent.add(g);
  return { body: g, screen };
}

// --- dogs ----------------------------------------------------------------
// After the photo of Rambi and Coco asleep in their bed: Coco curled in a C
// along the front of the bed, Rambi smaller and inside the curl, their
// heads together in the middle. Each body is one tube that swells and
// tapers along a curve, covered in a pixel fur texture.

type Coat = { base: string; light: string; dark: string; patch?: string };

/** Part of a curve, from `from` to `to`, as a curve of its own. */
class Span extends THREE.Curve<THREE.Vector3> {
  constructor(
    private curve: THREE.Curve<THREE.Vector3>,
    private from: number,
    private to: number,
  ) {
    super();
  }
  getPoint(t: number, out = new THREE.Vector3()) {
    return out.copy(this.curve.getPointAt(this.from + t * (this.to - this.from)));
  }
}

/**
 * A body along `curve`, `radius(u)` thick at each point, a little flatter
 * than it is wide. `from` and `to` take a slice of it (for the jersey).
 */
function bodyTube(curve: THREE.Curve<THREE.Vector3>, radius: (u: number) => number, from = 0, to = 1, grow = 1) {
  const segments = 18;
  const sides = 8;
  const geometry = new THREE.TubeGeometry(new Span(curve, from, to), segments, 1, sides, false);
  const position = geometry.attributes.position;
  const center = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = from + (i / segments) * (to - from);
    curve.getPointAt(u, center);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      p.fromBufferAttribute(position, k).sub(center).multiplyScalar(radius(u) * grow);
      p.y *= 0.8;
      p.add(center);
      position.setXYZ(k, p.x, p.y, p.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

const jerseyTexture = () => pixelTexture(64, 32, (ctx) => paintDogJersey(ctx, 64, 32));
let sharedJersey: THREE.Texture | undefined;

/**
 * One sleeping dog. `path` runs from the rump to the neck. Returns the part
 * that breathes and a way to dress it for game day.
 */
function curledDog(
  parent: THREE.Object3D,
  path: V3[],
  thickness: number,
  coat: Coat,
  head: { color: number; muzzle: number; ear: number; paw: number },
  seed: number,
  collar?: number,
) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
  const radius = (u: number) => thickness * (0.82 + 0.28 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - (u > 0.86 ? (u - 0.86) * 2.2 : 0));
  const fur = pixelTexture(64, 16, (ctx) => paintFur(ctx, 64, 16, coat, seed));
  fur.repeat.set(6, 2);
  const torso = new THREE.Group();
  parent.add(torso);
  textured(torso, bodyTube(curve, radius), fur, [0, 0, 0]);

  // Rounded rump and a tail tucked along it.
  const rump = curve.getPointAt(0);
  const rumpFur = pixelTexture(16, 16, (ctx) => paintFur(ctx, 16, 16, coat, seed + 1));
  textured(torso, new THREE.IcosahedronGeometry(radius(0) * 1.02, 1), rumpFur, [rump.x, rump.y, rump.z]).scale.y = 0.8;
  const tailAt = curve.getPointAt(0.08);
  const tail = textured(torso, new THREE.IcosahedronGeometry(1, 0), rumpFur, [tailAt.x + 0.02, tailAt.y + thickness * 0.5, tailAt.z + 0.03]);
  tail.scale.set(thickness * 0.9, thickness * 0.35, thickness * 0.4);
  tail.rotation.y = 0.8;

  // Front paws, tucked by the head.
  const neck = curve.getPointAt(1);
  const tangent = curve.getTangentAt(1);
  const side = new THREE.Vector3(-tangent.z, 0, tangent.x);
  for (const s of [-0.5, 0.5]) {
    const paw = blob(torso, [thickness * 0.5, thickness * 0.28, thickness * 0.3], [0, 0, 0], head.paw);
    paw.position.copy(neck).addScaledVector(tangent, thickness * 0.4).addScaledVector(side, s * thickness);
    paw.position.y = thickness * 0.25;
  }

  // Head: skull, muzzle, nose, closed eyes, floppy ears.
  const h = new THREE.Group();
  h.position.copy(neck).addScaledVector(tangent, thickness * 0.55);
  h.position.y = thickness * 0.75;
  h.rotation.y = Math.atan2(-tangent.z, tangent.x);
  h.rotation.z = -0.25;
  torso.add(h);
  const s = thickness / 0.08;
  blob(h, [0.072 * s, 0.062 * s, 0.066 * s], [0, 0, 0], head.color, 1);
  blob(h, [0.05 * s, 0.034 * s, 0.04 * s], [0.07 * s, -0.022 * s, 0], head.muzzle);
  blob(h, [0.014 * s, 0.012 * s, 0.016 * s], [0.118 * s, -0.016 * s, 0], 0x241d1b);
  for (const e of [-1, 1]) {
    box(h, [0.005 * s, 0.004 * s, 0.018 * s], [0.048 * s, 0.014 * s, e * 0.032 * s], 0x241d1b).rotation.y = e * 0.5;
    const ear = blob(h, [0.03 * s, 0.058 * s, 0.018 * s], [-0.012 * s, -0.022 * s, e * 0.066 * s], head.ear);
    ear.rotation.x = e * 0.4;
  }
  // A few shaggy tufts on top.
  const rand = seeded(seed);
  for (let i = 0; i < 5; i++) {
    blob(h, [0.02 * s, 0.016 * s, 0.02 * s], [(-0.03 + rand() * 0.05) * s, 0.05 * s, (rand() - 0.5) * 0.07 * s], head.color).rotation.set(rand() * 3, rand() * 3, 0);
  }

  if (collar) {
    const ring = mesh(torso, new THREE.TorusGeometry(radius(0.93) * 1.02, thickness * 0.09, 4, 10), collar, [0, 0, 0]);
    ring.position.copy(curve.getPointAt(0.93));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(0.93));
    ring.scale.y = 0.8;
  }

  // Game day jersey: a slightly larger sleeve over the middle of the body.
  sharedJersey ??= jerseyTexture();
  const jersey = textured(torso, bodyTube(curve, radius, 0.3, 0.86, 1.08), sharedJersey, [0, 0, 0], { side: THREE.DoubleSide });
  jersey.visible = false;

  return { torso, dress: (on: boolean) => (jersey.visible = on) };
}

/** Round, deep, shaggy bed. */
function dogBed(parent: THREE.Object3D) {
  const shag = pixelTexture(32, 32, (ctx) => paintFur(ctx, 32, 32, { base: '#cdb092', light: '#e2c9ad', dark: '#b39579' }, 3));
  shag.repeat.set(4, 2);
  textured(parent, new THREE.CylinderGeometry(0.37, 0.38, 0.05, 14), shag, [0, 0.025, 0]);
  textured(parent, new THREE.TorusGeometry(0.33, 0.06, 6, 16).rotateX(Math.PI / 2), shag, [0, 0.06, 0]);
  const rand = seeded(4);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const puff = textured(parent, new THREE.IcosahedronGeometry(1, 1), shag, [Math.cos(angle) * 0.35, 0.075 + rand() * 0.01, Math.sin(angle) * 0.35]);
    puff.scale.set(0.085, 0.045 + rand() * 0.012, 0.075);
    puff.rotation.y = -angle;
  }
}

// --- jacket --------------------------------------------------------------

/** Pullover windbreaker on a wall hook. Its details are painted on the front. */
function buildJacket(scene: THREE.Scene) {
  const jacket = group(scene, [1.04, 1.13, -0.44], 0, 'jacket');
  box(jacket, [0.035, 0.03, 0.06], [0, 0.31, 0.03], 0xc4c6c8);

  const shape = new THREE.Shape();
  const right = JACKET_OUTLINE;
  const left = [...right].reverse().map(([x, y]) => [-x, y] as [number, number]);
  [...right, ...left].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();

  const size = 512;
  const { ctx, texture } = canvasTexture(size, size);
  paintJacket(ctx, size);
  // Extruded faces use the outline's own coordinates as UVs, so map the
  // square the texture covers onto them.
  texture.repeat.set(1 / JACKET_SPAN, 1 / JACKET_SPAN);
  texture.offset.set(0.5, 0.5);

  const cloth = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false }), [
    new THREE.MeshLambertMaterial({ map: texture }),
    new THREE.MeshLambertMaterial({ color: 0x7a0000 }),
  ]);
  cloth.position.z = 0.012;
  cloth.castShadow = true;
  jacket.add(cloth);
  jacket.visible = false;
  return jacket;
}

// --- window --------------------------------------------------------------

/** The city is drawn large, then shrunk to about the size it shows at. */
const CITY_SHRINK = 4;

/**
 * Shrinks a drawing by `factor` for the pixel style. Each block becomes one
 * pixel: its average, unless one pixel in it is much brighter than the rest
 * (a lit window, a star), in which case that pixel wins. Plain averaging
 * would blur the lights away.
 */
function shrinkKeepingLights(source: HTMLCanvasElement, target: CanvasRenderingContext2D, factor: number) {
  const { width, height } = source;
  const from = source.getContext('2d')!.getImageData(0, 0, width, height).data;
  const w = Math.floor(width / factor);
  const h = Math.floor(height / factor);
  const out = target.createImageData(w, h);
  const light = (i: number) => 0.3 * from[i] + 0.59 * from[i + 1] + 0.11 * from[i + 2];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let sum = 0;
      let best = -1;
      let bestLight = -1;
      for (let dy = 0; dy < factor; dy++) {
        for (let dx = 0; dx < factor; dx++) {
          const i = ((y * factor + dy) * width + x * factor + dx) * 4;
          const l = light(i);
          r += from[i];
          g += from[i + 1];
          b += from[i + 2];
          sum += l;
          if (l > bestLight) {
            bestLight = l;
            best = i;
          }
        }
      }
      const n = factor * factor;
      const o = (y * w + x) * 4;
      if (bestLight - sum / n > 45) {
        out.data[o] = from[best];
        out.data[o + 1] = from[best + 1];
        out.data[o + 2] = from[best + 2];
      } else {
        out.data[o] = r / n;
        out.data[o + 1] = g / n;
        out.data[o + 2] = b / n;
      }
      out.data[o + 3] = 255;
    }
  }
  target.putImageData(out, 0, 0);
}

/**
 * One window, two cities. It shows New York until the blind is pulled, which
 * swaps the view to Los Angeles (see the blind animation in ./index.ts).
 * Night falls outside when the room lights go off.
 */
function buildWindow(scene: THREE.Scene) {
  const win = group(scene, [-1.12, 1.04, -0.44], 0, 'window');
  const pw = 888;
  const ph = 720;
  const views = new Map<string, THREE.Texture>();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.6), new THREE.MeshBasicMaterial());
  glass.position.z = 0.012;
  win.add(glass);

  /** Shows one of the two cities, by day or by night. Each view is drawn once. */
  const setView = (city: number, night: boolean) => {
    const key = `${city}${night}`;
    if (!views.has(key)) {
      const big = document.createElement('canvas');
      big.width = pw;
      big.height = ph;
      paintCity(big.getContext('2d')!, pw, ph, city === 0 ? 'ny' : 'la', night);
      views.set(key, pixelTexture(pw / CITY_SHRINK, ph / CITY_SHRINK, (ctx) => shrinkKeepingLights(big, ctx, CITY_SHRINK)));
    }
    glass.material.map = views.get(key)!;
    glass.material.needsUpdate = true;
  };

  // Blind, rolled up at the top. Its geometry hangs from the top edge so
  // scaling it in y pulls it down over the glass.
  const blind = box(win, [0.74, 0.6, 0.006], [0, 0.3, 0.03], 0xf1ece0);
  blind.geometry.translate(0, -0.3, 0);
  blind.scale.y = BLIND_REST;

  const frame = 0xfbfaf7;
  box(win, [0.8, 0.04, 0.05], [0, 0.32, 0.035], frame);
  box(win, [0.86, 0.04, 0.07], [0, -0.32, 0.045], frame);
  box(win, [0.04, 0.68, 0.05], [-0.39, 0, 0.035], frame);
  box(win, [0.04, 0.68, 0.05], [0.39, 0, 0.035], frame);
  box(win, [0.016, 0.6, 0.02], [0, 0, 0.022], frame);

  return { blind, setView };
}

// --- the room ------------------------------------------------------------

export function buildRoom(scene: THREE.Scene) {
  const screens = new Map<string, Screen>();

  // The wall and floor run past every edge of the view, so the room is the
  // whole page. Warm, light colors that sit well with the site palette.
  box(scene, [16, 0.02, 9], [0, -0.01, 4.05], 0x7d756d).castShadow = false;
  const wall = box(scene, [16, 7, 0.02], [0, 3.5, -0.45], 0xfbf7ee);
  wall.castShadow = false;
  // The wall faces away from the light, so it carries a little glow of its
  // own to stay bright. Turned off with the room lights (see ./index.ts).
  wall.material.emissive.set(0xfbf7ee);
  box(scene, [16, 0.07, 0.012], [0, 0.035, -0.434], 0xfbfaf7);
  const { blind, setView } = buildWindow(scene);

  // Standing desk: top, crossbar, two columns on long feet.
  const grain = pixelTexture(32, 32, (ctx) => paintGrain(ctx, 32, 32, '#f6f4ef', '#fbfaf6', '#ebe8e1'));
  grain.repeat.set(12, 6);
  textured(scene, new THREE.BoxGeometry(1.5, 0.03, 0.75), grain, [0, T - 0.015, 0]);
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
  const workLaptop = laptop(
    work,
    0.36,
    0.25,
    { body: 0xb4b7bc, edge: 0x7d8086, well: '#2b2c30', key: '#17181b', ink: '#c9cbd0', pad: 0xc7cacf },
    paintWork,
  );
  workLaptop.body.position.y = 0.125;
  workLaptop.body.rotation.x = 0.14;
  screens.set('work', workLaptop.screen);

  // Monitor.
  const monitor = group(scene, [0.03, T, -0.22], 0, 'monitor');
  box(monitor, [0.24, 0.012, 0.17], [0, 0.006, 0], 0x1c1c1f);
  box(monitor, [0.045, 0.2, 0.035], [0, 0.11, -0.03], 0x1c1c1f);
  box(monitor, [0.62, 0.37, 0.025], [0, 0.33, 0], 0x1c1c1f);
  screens.set('monitor', display(monitor, 0.59, 0.335, [0, 0.335, 0.0131], paintMonitor));

  // Personal laptop, flat on the desk toward the back, angled inward.
  const personal = group(scene, [0.55, T, -0.13], -0.35, 'personal');
  screens.set(
    'personal',
    laptop(
      personal,
      0.31,
      0.21,
      { body: 0x4a4658, edge: 0x2a2833, well: '#1d1c23', key: '#0e0e12', ink: '#b7b3c7', pad: 0x5a566a },
      paintPersonal,
    ).screen,
  );

  // Controller: body, two grips, two sticks.
  const controller = group(scene, [0.27, T, 0.0], 0.25, 'controller');
  const pad = new THREE.Group();
  controller.add(pad);
  box(pad, [0.11, 0.032, 0.062], [0, 0.03, 0], 0x18181b);
  const sticks: THREE.Mesh[] = [];
  for (const x of [-0.05, 0.05]) {
    cyl(pad, 0.021, 0.075, [x, 0.024, 0.03], 0x18181b, 8).rotation.x = Math.PI / 2 - 0.35;
    sticks.push(cyl(pad, 0.009, 0.014, [x * 0.5, 0.053, -0.004], 0x3a3a40, 8));
  }
  hitArea(controller, [0.19, 0.08, 0.15], [0, 0.04, 0.01]);

  // Pen cup behind the controller.
  cyl(scene, 0.038, 0.1, [0.3, T + 0.05, -0.26], 0x6d7f8c, 10);
  [0x2b4fa8, 0xa8541f, 0x2f4a36, 0xe6c84a].forEach((color, i) => {
    const pen = cyl(scene, 0.004, 0.15, [0.285 + i * 0.011, T + 0.1, -0.265 + (i % 2) * 0.014], color, 6);
    pen.rotation.z = 0.18 - i * 0.12;
  });

  // Coffee and banana. The mug and the banana are separate so each can move.
  const coffee = group(scene, [-0.13, T, 0], 0, 'coffee');
  const mug = new THREE.Group();
  coffee.add(mug);
  // The mug's crack, stripe and drips are painted on (paintMugWall).
  const mugWall = pixelTexture(48, 24, (ctx) => paintMugWall(ctx, 48, 24));
  textured(mug, new THREE.CylinderGeometry(0.042, 0.042, 0.085, 10, 1, true), mugWall, [0, 0.0425, 0], { side: THREE.DoubleSide });
  cyl(mug, 0.042, 0.004, [0, 0.002, 0], 0xd6d3cc, 10);
  const crema = pixelTexture(16, 16, (ctx) => paintCoffeeTop(ctx, 16, 16));
  textured(mug, new THREE.CylinderGeometry(0.039, 0.039, 0.004, 10), crema, [0, 0.078, 0]);
  mesh(mug, new THREE.TorusGeometry(0.024, 0.008, 4, 6, Math.PI).rotateZ(Math.PI / 2), 0xf1eee8, [-0.042, 0.045, 0]);
  // Coffee spilled on the desk in front of the mug. It stays put when the
  // mug lifts.
  const spill = pixelTexture(24, 24, (ctx) => paintSpill(ctx, 24, 24));
  const puddle = new THREE.Mesh(
    new THREE.PlaneGeometry(0.11, 0.11),
    new THREE.MeshLambertMaterial({ map: spill, transparent: true, alphaTest: 0.5 }),
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0.0, 0.0008, 0.075);
  puddle.receiveShadow = true;
  coffee.add(puddle);
  const banana = new THREE.Group();
  banana.position.set(0.14, 0, 0.12);
  coffee.add(banana);
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.09, 0.018, -0.02),
    new THREE.Vector3(0, 0.018, 0.045),
    new THREE.Vector3(0.09, 0.018, -0.03),
  );
  const peel = pixelTexture(32, 8, (ctx) => paintPeel(ctx, 32, 8));
  textured(banana, new THREE.TubeGeometry(curve, 6, 0.017, 5), peel, [0, 0, 0]);
  box(banana, [0.016, 0.012, 0.012], [-0.095, 0.02, -0.023], 0x5a4a2a);
  hitArea(coffee, [0.2, 0.05, 0.1], [0.14, 0.025, 0.12]);

  // Gum, keyboard, mouse pad with wrist rest, mouse. All well onto the desk.
  box(scene, [0.08, 0.015, 0.05], [0.18, T + 0.0075, 0.14], 0xc9dbe0);
  box(scene, [0.28, 0.01, 0.11], [-0.02, T + 0.005, 0.25], 0xfafafa);
  for (let row = 0; row < 4; row++) {
    box(scene, [0.262, 0.004, 0.019], [-0.02, T + 0.012, 0.214 + row * 0.024], 0xe6e6e2);
  }
  cyl(scene, 0.11, 0.006, [0.47, T + 0.003, 0.2], 0x141416, 16).scale.z = 1.25;
  blob(scene, [0.07, 0.014, 0.026], [0.47, T + 0.007, 0.305], 0x1b1b1e, 1);
  blob(scene, [0.028, 0.015, 0.048], [0.51, T + 0.016, 0.2], 0xfafafa, 1);

  // Poker chips on the pad, kept as one stack until they are shuffled.
  const chipGroup = group(scene, [0.41, T + 0.006, 0.14], 0, 'chips');
  const chips: THREE.Mesh[] = [];
  // Edge spots, as on real chips, so each chip reads on its own.
  const edge = (face: string, spot: string) =>
    pixelTexture(24, 2, (ctx) => {
      ctx.fillStyle = face;
      ctx.fillRect(0, 0, 24, 2);
      ctx.fillStyle = spot;
      for (let x = 0; x < 24; x += 4) ctx.fillRect(x, 0, 2, 2);
    });
  const chipLooks = [
    { face: 0x2b4fa8, edge: edge('#2b4fa8', '#f5f5f5') },
    { face: 0xf5f5f5, edge: edge('#f5f5f5', '#2b4fa8') },
  ];
  for (let i = 0; i < 6; i++) {
    const look = chipLooks[i < 3 ? 0 : 1];
    const top = new THREE.MeshLambertMaterial({ color: look.face, flatShading: true });
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, CHIP_HEIGHT, 12), [
      new THREE.MeshLambertMaterial({ map: look.edge, flatShading: true }),
      top,
      top,
    ]);
    chip.castShadow = true;
    chip.receiveShadow = true;
    chipGroup.add(chip);
    chips.push(chip);
  }
  hitArea(chipGroup, [0.13, 0.07, 0.08], [0, 0.035, 0]);

  // Round shaggy bed beside the desk, with the two dogs curled into each
  // other as in the photo: Coco larger, golden with grizzled gray-brown
  // ears and a red collar, her back to the room; Rambi smaller, cream,
  // inside her curl. Coordinates are on the bed, +z toward the room.
  const dogs = group(scene, [-1.08, 0, 0.02], 0.25, 'dogs');
  dogBed(dogs);
  const bed = new THREE.Group();
  bed.position.y = 0.045;
  dogs.add(bed);
  const coco = curledDog(
    bed,
    [[0.14, 0.07, 0.13], [0.0, 0.075, 0.18], [-0.15, 0.075, 0.11], [-0.2, 0.075, -0.03], [-0.11, 0.07, -0.12]],
    0.1,
    { base: '#b98a4f', light: '#c99b60', dark: '#a57944' },
    { color: 0xa5804f, muzzle: 0xc8a06a, ear: 0x6f5d4b, paw: 0xc79660 },
    11,
    0xc0282d,
  );
  const rambi = curledDog(
    bed,
    [[0.05, 0.08, 0.03], [0.17, 0.08, 0.0], [0.17, 0.08, -0.12], [0.06, 0.075, -0.18]],
    0.075,
    { base: '#e4c992', light: '#eed6a6', dark: '#d4b57f' },
    { color: 0xe6cc98, muzzle: 0xeedcb4, ear: 0xd7b47a, paw: 0xe9d3a6 },
    23,
  );

  // Light switch, low on the wall to the right of the desk. It is wired to
  // the site's light and dark themes.
  const lightSwitch = group(scene, [0.95, 0.56, -0.44], 0, 'switch');
  box(lightSwitch, [0.08, 0.12, 0.015], [0, 0, 0.0075], 0xfbfaf7);
  const toggle = box(lightSwitch, [0.025, 0.04, 0.02], [0, 0.015, 0.02], 0xd6d3cc);
  hitArea(lightSwitch, [0.16, 0.2, 0.04], [0, 0, 0.02]);

  // Game day button on the wall. It brings out the jacket and the jerseys.
  const gameday = group(scene, [0.5, 1.3, -0.44], 0, 'gameday');
  box(gameday, [0.16, 0.16, 0.02], [0, 0, 0.01], 0xfbfaf7);
  const cap = cyl(gameday, 0.05, 0.03, [0, 0, 0.035], 0x8c8c8c);
  cap.rotation.x = Math.PI / 2;

  const jacket = buildJacket(scene);
  const dressForGameDay = (on: boolean) => {
    jacket.visible = on;
    coco.dress(on);
    rambi.dress(on);
    (cap.material as THREE.MeshLambertMaterial).color.set(on ? CARDINAL : 0x8c8c8c);
  };

  return {
    screens,
    chips,
    pad,
    sticks,
    mug,
    banana,
    dressForGameDay,
    breathers: [coco.torso, rambi.torso],
    blind,
    setView,
    toggle,
    wall,
  };
}
