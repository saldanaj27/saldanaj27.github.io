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
  paintBall,
  paintBlind,
  paintCarpet,
  paintControllerTop,
  paintGum,
  paintLeaves,
  paintMap,
  paintPenCup,
  paintBadge,
  paintPeruFlag,
  paintRug,
  paintClay,
  paintCracks,
  crackPaths,
  paintCatFace,
  paintGlobe,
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

/** Draws large with `paint`, then shrinks by `factor` keeping bright details (gold piping, lights). */
function pixelFromLarge(width: number, height: number, factor: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const big = document.createElement('canvas');
  big.width = width;
  big.height = height;
  paint(big.getContext('2d')!);
  return pixelTexture(width / factor, height / factor, (ctx) => shrinkKeepingLights(big, ctx, factor));
}

/** A grainy pixel surface in one color, for plain painted things. */
function grainTexture(base: string, light: string, dark: string, repeat: [number, number] = [1, 1]) {
  const t = pixelTexture(16, 16, (ctx) => paintGrain(ctx, 16, 16, base, light, dark));
  t.repeat.set(...repeat);
  return t;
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
  const pw = 1024;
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

  return { torso, head: h, tail, dress: (on: boolean) => (jersey.visible = on) };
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
  const texture = pixelFromLarge(size, size, 4, (ctx) => paintJacket(ctx, size));
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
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
  const ribs = pixelTexture(8, 24, (ctx) => paintBlind(ctx, 8, 24));
  ribs.repeat.set(6, 3);
  const blind = textured(win, new THREE.BoxGeometry(0.74, 0.6, 0.006), ribs, [0, 0.3, 0.03]);
  blind.geometry.translate(0, -0.3, 0);
  blind.scale.y = BLIND_REST;

  const paint = grainTexture('#fbfaf7', '#ffffff', '#ecebe6', [4, 1]);
  const frame = (size: V3, pos: V3) => textured(win, new THREE.BoxGeometry(...size), paint, pos);
  frame([0.8, 0.04, 0.05], [0, 0.32, 0.035]);
  frame([0.86, 0.04, 0.07], [0, -0.32, 0.045]);
  frame([0.04, 0.68, 0.05], [-0.39, 0, 0.035]);
  frame([0.04, 0.68, 0.05], [0.39, 0, 0.035]);
  frame([0.016, 0.6, 0.02], [0, 0, 0.022]);

  return { blind, setView };
}

// --- the room ------------------------------------------------------------

/** `onTexture` is called when a texture finishes loading late (the photos). */
const easeInOut01 = (t: number) => t * t * (3 - 2 * t);

export function buildRoom(scene: THREE.Scene, onTexture?: () => void) {
  const screens = new Map<string, Screen>();

  // The wall and floor run past every edge of the view, so the room is the
  // whole page. Warm, light colors that sit well with the site palette.
  const carpet = pixelTexture(32, 32, (ctx) => paintCarpet(ctx, 32, 32));
  carpet.repeat.set(80, 45);
  textured(scene, new THREE.BoxGeometry(16, 0.02, 9), carpet, [0, -0.01, 4.05]).castShadow = false;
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
  const padTop = pixelTexture(32, 14, (ctx) => paintControllerTop(ctx, 32, 14));
  const padSide = new THREE.MeshLambertMaterial({ color: 0x18181b, flatShading: true });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.062), [
    padSide,
    padSide,
    new THREE.MeshLambertMaterial({ map: padTop, flatShading: true }),
    padSide,
    padSide,
    padSide,
  ]);
  body.position.set(0, 0.03, 0);
  body.castShadow = true;
  pad.add(body);
  const sticks: THREE.Mesh[] = [];
  for (const x of [-0.05, 0.05]) {
    cyl(pad, 0.021, 0.075, [x, 0.024, 0.03], 0x18181b, 8).rotation.x = Math.PI / 2 - 0.35;
    sticks.push(cyl(pad, 0.009, 0.014, [x * 0.5, 0.053, -0.004], 0x3a3a40, 8));
  }
  hitArea(controller, [0.19, 0.08, 0.15], [0, 0.04, 0.01]);

  // Pen cup behind the controller.
  const cup = pixelTexture(32, 16, (ctx) => paintPenCup(ctx, 32, 16));
  textured(scene, new THREE.CylinderGeometry(0.038, 0.038, 0.1, 10), cup, [0.3, T + 0.05, -0.26]);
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
  const gum = pixelTexture(16, 10, (ctx) => paintGum(ctx, 16, 10));
  textured(scene, new THREE.BoxGeometry(0.08, 0.015, 0.05), gum, [0.18, T + 0.0075, 0.14]);
  // Desk keyboard: white, the same layout as the laptops'.
  box(scene, [0.28, 0.01, 0.11], [-0.02, T + 0.005, 0.25], 0xfafafa);
  const deskKeys = pixelTexture(KEYBOARD_UNITS.w * KEY_UNIT, Math.ceil(KEYBOARD_UNITS.h * KEY_UNIT), (ctx) =>
    paintKeyboard(ctx, '#dcdcd7', '#fbfbf9', '#8d8d88'),
  );
  const deskKeyboard = textured(scene, new THREE.PlaneGeometry(0.264, 0.264 * (KEYBOARD_UNITS.h / KEYBOARD_UNITS.w)), deskKeys, [-0.02, T + 0.0105, 0.25]);
  deskKeyboard.rotation.x = -Math.PI / 2;
  deskKeyboard.castShadow = false;
  textured(scene, new THREE.CylinderGeometry(0.11, 0.11, 0.006, 16), grainTexture('#141416', '#202024', '#0c0c0e', [3, 3]), [0.47, T + 0.003, 0.2]).scale.z = 1.25;
  blob(scene, [0.07, 0.014, 0.026], [0.47, T + 0.007, 0.305], 0x1b1b1e, 1);
  const mouse = textured(scene, new THREE.IcosahedronGeometry(1, 1), grainTexture('#fafafa', '#ffffff', '#e4e4e0'), [0.51, T + 0.016, 0.2]);
  mouse.scale.set(0.028, 0.015, 0.048);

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
  const gameday = group(scene, [0.64, 1.33, -0.44], 0, 'gameday');
  box(gameday, [0.16, 0.16, 0.02], [0, 0, 0.01], 0xfbfaf7);
  const cap = cyl(gameday, 0.05, 0.03, [0, 0, 0.035], 0x8c8c8c);
  cap.rotation.x = Math.PI / 2;
  // A gold rim, so the lit button reads as a button and not a flag.
  mesh(gameday, new THREE.TorusGeometry(0.056, 0.009, 4, 16), GOLD, [0, 0, 0.034]);

  const jacket = buildJacket(scene);
  const dressForGameDay = (on: boolean) => {
    jacket.visible = on;
    coco.dress(on);
    rambi.dress(on);
    (cap.material as THREE.MeshLambertMaterial).color.set(on ? CARDINAL : 0x8c8c8c);
  };

  // --- room additions ----------------------------------------------------
  // Rug under the desk.
  const rug = pixelTexture(96, 56, (ctx) => paintRug(ctx, 96, 56));
  rug.wrapS = THREE.ClampToEdgeWrapping;
  rug.wrapT = THREE.ClampToEdgeWrapping;
  const rugMesh = textured(scene, new THREE.BoxGeometry(1.7, 0.006, 1.0), rug, [0.05, 0.003, 0.12]);
  rugMesh.castShadow = false;

  // Shelf above the work laptop: a plant, then trinkets. Each trinket plays
  // a short animation when clicked (`trinkets`, run by ./index.ts).
  const SHELF_Y = 1.3;
  const wood = grainTexture('#c79a6b', '#d6ab7c', '#b5875a', [6, 1]);
  textured(scene, new THREE.BoxGeometry(0.76, 0.022, 0.15), wood, [-0.33, SHELF_Y, -0.365]);
  for (const x of [-0.64, -0.03]) box(scene, [0.02, 0.06, 0.1], [x, SHELF_Y - 0.04, -0.39], 0x8e8f93);
  const onShelf = SHELF_Y + 0.011;
  /** A trinket's animation: `step(t)` for t from 0 to 1, back at rest at 1. */
  const trinkets = new Map<string, { ms: number; step: (t: number) => void }>();

  // The dogs: Rambi lifts his head and looks around, Coco's tail thumps,
  // she peeks too, and they both go back to sleep.
  const rambiRest = { y: rambi.head.rotation.y, z: rambi.head.rotation.z, h: rambi.head.position.y };
  const cocoRest = { z: coco.head.rotation.z, h: coco.head.position.y, tail: coco.tail.rotation.y };
  trinkets.set('dogs', {
    ms: 3600,
    step: (t) => {
      const up = easeInOut01(Math.min(Math.max((t - 0.04) / 0.22, 0), 1)) * (1 - easeInOut01(Math.min(Math.max((t - 0.72) / 0.22, 0), 1)));
      rambi.head.rotation.z = rambiRest.z + up * 0.9;
      rambi.head.rotation.y = rambiRest.y + up * Math.sin(t * Math.PI * 3) * 0.4;
      rambi.head.position.y = rambiRest.h + up * 0.06;
      const peek = Math.sin(Math.min(Math.max((t - 0.3) / 0.45, 0), 1) * Math.PI);
      coco.head.rotation.z = cocoRest.z + peek * 0.6;
      coco.head.position.y = cocoRest.h + peek * 0.03;
      coco.tail.rotation.y = cocoRest.tail + Math.sin(t * Math.PI * 16) * 0.8 * Math.sin(t * Math.PI);
    },
  });
  const ease = (t: number) => t * t * (3 - 2 * t);
  const window01 = (t: number, from: number, to: number) => Math.min(Math.max((t - from) / (to - from), 0), 1);

  const plant = group(scene, [-0.665, onShelf, -0.37]);
  textured(plant, new THREE.CylinderGeometry(0.04, 0.032, 0.06, 8), grainTexture('#c0643f', '#d1764f', '#a5532f'), [0, 0.03, 0]);
  const leaves = pixelTexture(16, 16, (ctx) => paintLeaves(ctx, 16, 16));
  [[0, 0.1, 0, 0.05], [-0.035, 0.085, 0.01, 0.035], [0.035, 0.09, -0.01, 0.038], [0.01, 0.13, 0.01, 0.03]].forEach(([x, y, z, r]) => {
    const leaf = textured(plant, new THREE.IcosahedronGeometry(r, 0), leaves, [x, y, z]);
    leaf.scale.y = 1.2;
  });
  // A trailing vine over the front of the shelf.
  [0, 1, 2].forEach((i) => textured(plant, new THREE.IcosahedronGeometry(0.014, 0), leaves, [0.03 + i * 0.008, 0.02 - i * 0.03, 0.05]));

  // Scuba mask: lifted, it tips forward and the last of the seawater
  // drips out onto the shelf.
  const scuba = group(scene, [-0.56, onShelf, -0.36], 0.2, 'scuba');
  scuba.scale.setScalar(1.25);
  const mask = new THREE.Group();
  scuba.add(mask);
  box(mask, [0.088, 0.048, 0.026], [0, 0.024, 0], 0x1f6f8b);
  for (const x of [-0.02, 0.02]) {
    const lens = box(mask, [0.034, 0.032, 0.004], [x, 0.027, 0.014], 0xbfe6f2);
    lens.material.emissive.set(0x2a4a55);
  }
  box(mask, [0.02, 0.018, 0.014], [0, 0.006, 0.016], 0x174f63);
  const strap = mesh(mask, new THREE.TorusGeometry(0.04, 0.005, 4, 14), 0x16181c, [0, 0.024, -0.03]);
  strap.rotation.x = Math.PI / 2;
  strap.scale.y = 0.6;
  mask.rotation.x = -0.35;
  const water = 0x8fd0e8;
  const seawater = cyl(scuba, 0.04, 0.002, [0, 0.001, 0.035], water, 10);
  seawater.material.transparent = true;
  seawater.material.opacity = 0.85;
  seawater.castShadow = false;
  seawater.visible = false;
  const drops = [-0.025, 0.012, -0.006, 0.028, 0.002, -0.018, 0.02, -0.012, 0.006, -0.022].map((x) => {
    const drop = box(scuba, [0.01, 0.016, 0.01], [x, 0, 0.03], water);
    drop.castShadow = false;
    drop.visible = false;
    return drop;
  });
  hitArea(scuba, [0.1, 0.08, 0.07], [0, 0.03, 0]);
  trinkets.set('scuba', {
    ms: 2800,
    step: (t) => {
      const lift = ease(window01(t, 0, 0.2)) * (1 - ease(window01(t, 0.75, 0.95)));
      mask.position.set(0, lift * 0.13, lift * 0.02);
      mask.rotation.x = -0.35 + lift * 1.2;
      drops.forEach((drop, i) => {
        const u = window01(t, 0.22 + i * 0.045, 0.32 + i * 0.045);
        drop.visible = u > 0 && u < 1;
        drop.position.y = 0.11 * (1 - u * u);
      });
      const pool = window01(t, 0.3, 0.7) * (1 - window01(t, 0.85, 1));
      seawater.visible = pool > 0;
      seawater.scale.set(pool, 1, pool * 0.7);
    },
  });

  // The New 7 Wonders: a globe with a gold pin on each. It spins once and
  // the pins pop up one at a time.
  const wonders = group(scene, [-0.46, onShelf, -0.37], 0, 'wonders');
  cyl(wonders, 0.028, 0.008, [0, 0.004, 0], 0x3b3226, 10);
  cyl(wonders, 0.004, 0.03, [0, 0.02, 0], 0xb08d3a, 6);
  const axis = new THREE.Group();
  axis.position.set(0, 0.082, 0);
  axis.rotation.z = 0.41;
  wonders.add(axis);
  const meridian = mesh(axis, new THREE.TorusGeometry(0.053, 0.003, 4, 16, Math.PI), 0xb08d3a, [0, 0, 0]);
  meridian.rotation.z = Math.PI / 2;
  const globe = textured(axis, new THREE.SphereGeometry(0.048, 16, 10), pixelTexture(32, 16, (ctx) => paintGlobe(ctx, 32, 16)), [0, 0, 0]);
  // Great Wall, Petra, Christ the Redeemer, Machu Picchu, Chichén Itzá,
  // the Colosseum, the Taj Mahal: [latitude, longitude].
  const sites: [number, number][] = [[40, 116], [30, 35], [-23, -43], [-13, -72], [21, -88], [42, 12], [27, 78]];
  const pins = sites.map(([lat, lon]) => {
    const phi = THREE.MathUtils.degToRad(lon + 180);
    const theta = THREE.MathUtils.degToRad(lat);
    const pin = mesh(globe, new THREE.OctahedronGeometry(0.006, 0), GOLD, [0, 0, 0]);
    pin.position.set(-Math.cos(phi) * Math.cos(theta), Math.sin(theta), Math.sin(phi) * Math.cos(theta)).multiplyScalar(0.049);
    pin.material.emissive.set(0x6b4a00);
    pin.castShadow = false;
    return pin;
  });
  hitArea(wonders, [0.11, 0.15, 0.1], [0, 0.07, 0]);
  trinkets.set('wonders', {
    ms: 3200,
    step: (t) => {
      globe.rotation.y = ease(window01(t, 0, 0.85)) * Math.PI * 2;
      pins.forEach((pin, i) => {
        const u = window01(t, 0.1 + i * 0.1, 0.3 + i * 0.1);
        pin.scale.setScalar(1 + Math.sin(u * Math.PI) * 1.4);
      });
    },
  });

  // Terracotta warrior: it trembles, cracks, and light shows through the
  // cracks as if something inside wants out. Then it settles, whole again.
  const warrior = group(scene, [-0.375, onShelf, -0.37], 0.15, 'warrior');
  const CLAY_W = 16;
  const CLAY_H = 32;
  const cracks = crackPaths(11, CLAY_W, CLAY_H, 4);
  const clay = pixelTexture(CLAY_W, CLAY_H, (ctx) => paintClay(ctx, CLAY_W, CLAY_H));
  const glowMap = pixelTexture(CLAY_W, CLAY_H, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CLAY_W, CLAY_H);
  });
  let crackStage = -1;
  const drawCracks = (stage: number, glow: boolean) => {
    const key = stage * 2 + (glow ? 1 : 0);
    if (key === crackStage) return;
    crackStage = key;
    const amount = stage / 4;
    const c = (clay.image as HTMLCanvasElement).getContext('2d')!;
    paintClay(c, CLAY_W, CLAY_H);
    paintCracks(c, cracks, amount, glow ? '#ffd27a' : '#2a160c');
    const g = (glowMap.image as HTMLCanvasElement).getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, CLAY_W, CLAY_H);
    if (glow) paintCracks(g, cracks, amount, '#ffffff');
    clay.needsUpdate = true;
    glowMap.needsUpdate = true;
  };
  const clayMaterial = new THREE.MeshLambertMaterial({ map: clay, emissiveMap: glowMap, emissive: 0xffb347, emissiveIntensity: 0, flatShading: true });
  const figure = new THREE.Group();
  warrior.add(figure);
  const part = (size: V3, pos: V3) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), clayMaterial);
    m.position.set(...pos);
    m.castShadow = true;
    figure.add(m);
  };
  box(warrior, [0.052, 0.01, 0.042], [0, 0.005, 0], 0x6e4a33);
  part([0.014, 0.036, 0.016], [-0.009, 0.028, 0]);
  part([0.014, 0.036, 0.016], [0.009, 0.028, 0]);
  part([0.042, 0.048, 0.027], [0, 0.07, 0]);
  part([0.048, 0.012, 0.02], [0, 0.078, 0.01]);
  part([0.023, 0.025, 0.023], [0, 0.107, 0]);
  part([0.01, 0.01, 0.01], [0.005, 0.124, -0.003]);
  const glowLight = new THREE.PointLight(0xffb347, 0, 0.3);
  glowLight.position.set(0, 0.03, 0.06);
  warrior.add(glowLight);
  hitArea(warrior, [0.07, 0.15, 0.06], [0, 0.065, 0]);
  trinkets.set('warrior', {
    ms: 3600,
    step: (t) => {
      const stage = t >= 1 ? 0 : Math.ceil(window01(t, 0.1, 0.55) * 4);
      const glow = t > 0.5 && t < 0.92;
      drawCracks(stage, glow);
      const shake = t < 0.15 ? 0.03 : t > 0.45 && t < 0.8 ? 0.05 : 0.012;
      figure.rotation.z = t >= 1 ? 0 : Math.sin(t * 90) * shake;
      const light = Math.sin(window01(t, 0.5, 0.92) * Math.PI);
      clayMaterial.emissiveIntensity = light * 2.2;
      glowLight.intensity = light * 0.12;
    },
  });

  // Japan: a lucky cat (maneki-neko) that beckons with its raised paw.
  const japan = group(scene, [-0.29, onShelf, -0.37], 0.2, 'japan');
  const white = 0xf7f3ea;
  box(japan, [0.05, 0.045, 0.04], [0, 0.0225, 0], white);
  box(japan, [0.052, 0.006, 0.042], [0, 0.047, 0], 0xc0282d);
  const bell = mesh(japan, new THREE.IcosahedronGeometry(0.006, 0), GOLD, [0, 0.043, 0.023]);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.058, 0.045, 0.045),
    [white, white, white, white, -1, white].map((c) =>
      c === -1
        ? new THREE.MeshLambertMaterial({ map: pixelTexture(14, 12, (ctx) => paintCatFace(ctx, 14, 12)), flatShading: true })
        : new THREE.MeshLambertMaterial({ color: c, flatShading: true }),
    ),
  );
  head.position.set(0, 0.073, 0);
  head.castShadow = true;
  japan.add(head);
  for (const x of [-0.019, 0.019]) mesh(japan, new THREE.ConeGeometry(0.011, 0.017, 4), white, [x, 0.103, 0]).rotation.y = Math.PI / 4;
  box(japan, [0.014, 0.012, 0.012], [0.013, 0.006, 0.024], white);
  const shoulder = new THREE.Group();
  shoulder.position.set(-0.038, 0.05, 0.012);
  shoulder.rotation.z = 0.2;
  japan.add(shoulder);
  box(shoulder, [0.015, 0.046, 0.015], [0, 0.023, 0], 0xece6d8);
  box(shoulder, [0.012, 0.008, 0.003], [0, 0.04, 0.008], 0xf08aa0);
  hitArea(japan, [0.08, 0.13, 0.06], [0, 0.055, 0]);
  trinkets.set('japan', {
    ms: 2600,
    step: (t) => {
      const on = Math.sin(t * Math.PI);
      shoulder.rotation.z = 0.2 + Math.sin(t * Math.PI * 8) * 0.55 * on;
      head.rotation.z = Math.sin(t * Math.PI * 2) * 0.12 * on;
      bell.position.x = Math.sin(t * Math.PI * 10) * 0.003 * on;
    },
  });

  // Soccer ball: kicked up, it bounces lower and lower until it rests.
  const ball = group(scene, [-0.19, onShelf, -0.37], 0, 'ball');
  const BALL_R = 0.045;
  const ballMesh = textured(ball, new THREE.IcosahedronGeometry(BALL_R, 1), pixelTexture(24, 24, (ctx) => paintBall(ctx, 24, 24)), [0, BALL_R, 0]);
  const bounces = [0, 1, 2, 3, 4, 5].map((i) => ({ height: 0.12 * 0.5 ** i, time: Math.SQRT1_2 ** i }));
  const flightTime = bounces.reduce((sum, b) => sum + b.time, 0);
  hitArea(ball, [0.1, 0.1, 0.1], [0, BALL_R, 0]);
  trinkets.set('ball', {
    ms: 2200,
    step: (t) => {
      let u = Math.min(t / 0.95, 1) * flightTime;
      let y = 0;
      for (const b of bounces) {
        if (u <= b.time) {
          const p = u / b.time;
          y = 4 * b.height * p * (1 - p);
          break;
        }
        u -= b.time;
      }
      ballMesh.position.y = BALL_R + y;
      ballMesh.rotation.z = -(1 - (1 - t) ** 2) * Math.PI * 3;
    },
  });

  // Peru's flag: it waves, from the pole out.
  const flag = group(scene, [-0.08, onShelf, -0.37], -0.75, 'flag');
  cyl(flag, 0.022, 0.012, [0, 0.006, 0], 0x3b3226, 8);
  cyl(flag, 0.003, 0.16, [0, 0.08, 0], 0xc4c6c8, 6);
  const cloth = new THREE.PlaneGeometry(0.09, 0.06, 9, 3);
  const rest = Float32Array.from(cloth.attributes.position.array);
  const flagMesh = textured(flag, cloth, pixelTexture(18, 12, (ctx) => paintPeruFlag(ctx, 18, 12)), [0.047, 0.13, 0], {
    side: THREE.DoubleSide,
  });
  flagMesh.castShadow = false;
  hitArea(flag, [0.12, 0.18, 0.06], [0.03, 0.09, 0]);
  trinkets.set('flag', {
    ms: 3000,
    step: (t) => {
      const positions = cloth.attributes.position;
      const on = Math.sin(t * Math.PI);
      for (let i = 0; i < positions.count; i++) {
        const x = rest[i * 3];
        const out = (x + 0.045) / 0.09;
        const wave = Math.sin(out * 6 - t * 36);
        positions.setZ(i, wave * 0.022 * out * on);
        positions.setX(i, x - out * 0.008 * on);
        positions.setY(i, rest[i * 3 + 1] + Math.cos(out * 6 - t * 36) * 0.006 * out * on);
      }
      positions.needsUpdate = true;
    },
  });

  // Framed map: Los Angeles to New York.
  const map = group(scene, [0.2, 1.39, -0.44], 0, 'map');
  box(map, [0.27, 0.19, 0.015], [0, 0, 0.0075], 0x3b3226);
  const mapTexture = pixelTexture(64, 42, (ctx) => paintMap(ctx, 64, 42));
  textured(map, new THREE.PlaneGeometry(0.24, 0.16), mapTexture, [0, 0, 0.0155]).castShadow = false;
  // A plane flies the route, LA to NYC, leaving its trail.
  let planeAt = -1;
  trinkets.set('map', {
    ms: 3600,
    step: (t) => {
      const at = t >= 1 ? -1 : Math.round(easeInOut01(t) * 60) / 60;
      if (at === planeAt) return;
      planeAt = at;
      paintMap((mapTexture.image as HTMLCanvasElement).getContext('2d')!, 64, 42, at < 0 ? undefined : at);
      mapTexture.needsUpdate = true;
    },
  });

  // Work badges, hung on lanyards. Our own lettering, not a company logo.
  // Add an entry to hang another to the left of the first.
  const BADGES = [{ id: 'badge', name: 'FICO', color: '#1f3a5f' }];
  BADGES.forEach(({ id, name, color }, i) => {
    const hung = group(scene, [-1.04 - i * 0.1, 1.49, -0.44], 0, id);
    const swing = new THREE.Group();
    swing.position.y = 0.11;
    hung.add(swing);
    box(hung, [0.012, 0.012, 0.012], [0, 0.11, 0.006], 0xc4c6c8);
    for (const side of [-1, 1]) {
      const strap = box(swing, [0.008, 0.095, 0.003], [side * 0.014, -0.043, 0.006], Number(`0x${color.slice(1)}`));
      strap.rotation.z = side * 0.3;
    }
    const face = pixelTexture(32, 40, (ctx) => paintBadge(ctx, 32, 40, name, color));
    textured(swing, new THREE.BoxGeometry(0.075, 0.094, 0.005), face, [0, -0.135, 0.006]);
    hitArea(hung, [0.095, 0.22, 0.03], [0, 0, 0.015]);
    trinkets.set(id, {
      ms: 1800,
      step: (t) => (swing.rotation.z = Math.sin(t * Math.PI * 6) * 0.28 * (1 - t)),
    });
  });

  // Violet graduation cap for NYU, pinned flat to the wall. The tassel swings.
  const gradcap = group(scene, [-0.86, 1.49, -0.44], 0, 'gradcap');
  const VIOLET = 0x57068c;
  box(gradcap, [0.085, 0.055, 0.025], [0, -0.035, 0.0125], 0x45056f);
  // A square on its corner, squashed: the mortarboard seen from the front.
  const top = new THREE.Group();
  top.scale.y = 0.55;
  gradcap.add(top);
  box(top, [0.115, 0.115, 0.012], [0, 0, 0.032], VIOLET).rotation.z = Math.PI / 4;
  cyl(gradcap, 0.01, 0.008, [0, 0, 0.042], 0xe6c84a, 8).rotation.x = Math.PI / 2;
  const tassel = new THREE.Group();
  tassel.position.set(0, 0, 0.044);
  gradcap.add(tassel);
  const cord = box(tassel, [0.062, 0.005, 0.004], [0.028, -0.012, 0], 0xe6c84a);
  cord.rotation.z = -0.42;
  box(tassel, [0.006, 0.05, 0.004], [0.056, -0.048, 0], 0xe6c84a);
  box(tassel, [0.016, 0.026, 0.008], [0.056, -0.08, 0], 0xe6c84a);
  hitArea(gradcap, [0.18, 0.18, 0.05], [0, -0.01, 0.025]);
  trinkets.set('gradcap', {
    ms: 2000,
    step: (t) => (tassel.rotation.z = Math.sin(t * Math.PI * 6) * 0.3 * (1 - t)),
  });

  // A photo strip, pinned right of the monitor. It opens the Photos window.
  const strip = group(scene, [0.44, 1.13, -0.44], 0, 'photos');
  box(strip, [0.066, 0.21, 0.003], [0, 0, 0.0015], 0xfbfbf8);
  const shots = ['/photos/family-4.jpg', '/photos/family-2.jpg', '/photos/family-1.jpg'];
  shots.forEach((src, i) => {
    const texture = pixelTexture(16, 14, (ctx) => {
      ctx.fillStyle = '#d6d3cc';
      ctx.fillRect(0, 0, 16, 14);
    });
    const photo = textured(strip, new THREE.PlaneGeometry(0.054, 0.054), texture, [0, 0.068 - i * 0.066, 0.004]);
    photo.castShadow = false;
    const image = new Image();
    image.onload = () => {
      const ctx = (texture.image as HTMLCanvasElement).getContext('2d')!;
      // Cover-crop the photo into the small square, then let it show as pixels.
      const side = Math.min(image.width, image.height);
      ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 16, 14);
      texture.needsUpdate = true;
      onTexture?.();
    };
    image.src = src;
  });
  box(strip, [0.012, 0.012, 0.01], [0, 0.1, 0.006], 0xd91023);

  // Desk lamp, back right corner, leaning over the personal laptop. On in
  // the dark theme, and a click toggles it.
  const lamp = group(scene, [0.68, T, -0.3], 0.5, 'lamp');
  const metal = grainTexture('#2b2d33', '#3a3d45', '#1f2126');
  textured(lamp, new THREE.CylinderGeometry(0.055, 0.06, 0.014, 10), metal, [0, 0.007, 0]);
  const arm1 = textured(lamp, new THREE.CylinderGeometry(0.007, 0.007, 0.26, 6), metal, [0, 0.13, 0]);
  arm1.rotation.z = 0.25;
  arm1.position.x = -0.032;
  const arm2 = textured(lamp, new THREE.CylinderGeometry(0.007, 0.007, 0.2, 6), metal, [-0.12, 0.3, 0]);
  arm2.rotation.z = 1.2;
  const shade = textured(lamp, new THREE.ConeGeometry(0.05, 0.07, 10, 1, true), metal, [-0.21, 0.29, 0], { side: THREE.DoubleSide });
  // Tip toward the arm, open end down and out, the way the light goes.
  shade.rotation.z = -0.3;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9a9690 }));
  bulb.position.set(-0.218, 0.27, 0);
  lamp.add(bulb);
  const lampLight = new THREE.SpotLight(0xffd9a0, 0, 1.4, 0.8, 0.6, 1.2);
  lampLight.position.copy(bulb.position);
  // Straight out of the shade's opening, onto the desk.
  lampLight.target.position.set(-0.218 - 0.3 * 0.6, 0.27 - 0.95 * 0.6, 0);
  lamp.add(lampLight, lampLight.target);
  const setLamp = (on: boolean) => {
    lampLight.intensity = on ? 2.4 : 0;
    bulb.material.color.set(on ? 0xffe6b0 : 0x9a9690);
  };

  return {
    trinkets,
    setLamp,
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
