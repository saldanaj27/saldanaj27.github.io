// The desk homepage (design/DESK-PLAN.md): camera, picking, screens, notes
// and the small animations. Models live in ./scene.ts, drawings in ./art.ts,
// and the content in Desk.astro. Clicking a screen zooms the camera in and
// lays that screen's panel over the display. Clicking a trinket plays its
// animation and shows a short note that fades on its own.
import * as THREE from 'three';
import { gameDays } from '../../data/gamedays';
import { setScreenSource, type Palette } from './art';
import { BLIND_REST, CHIP_HEIGHT, buildRoom } from './scene';

/** Where the camera looks, and the direction it looks from. */
const CAM_TARGET = new THREE.Vector3(-0.1, 0.76, 0);
const CAM_DIR = new THREE.Vector3(0, 0.42, 1).normalize();
const VFOV = 30;
/** Half the width and height of the scene the home view must keep in frame. */
const FRAME = { halfWidth: 1.45, halfHeight: 0.98, compactHalfWidth: 1.25 };
/** How much of the view a zoomed screen fills. */
const SCREEN_FILL = 0.9;
/** Below this stage width a screen is too small to read, so its panel fills the stage. */
const COMPACT_WIDTH = 700;
/** Style A: the scene is drawn this many page pixels to a pixel, then scaled
 * up with hard edges (Desk.astro sets `image-rendering: pixelated`). */
const PIXEL_SIZE = 1.5;
const COMPACT_PIXEL_SIZE = 1.25;

const CHIP_GAP = 0.032;
const SHUFFLE_MS = 1100;
const BLIND_MS = 1300;
const RUMBLE_MS = 700;
const SIP_MS = 1600;
const NOTE_MS = 3800;
/** How long each photo shows in a note's slideshow (the globe's wonders). */
const CYCLE_MS = 1100;
/** How long the camera takes to fly to a screen or back. */
const MOVE_MS = 700;
/**
 * The screen's real panel fades in over the drawing between these points of
 * the flight, so pixels turn sharp gradually, and takes clicks at the end.
 */
const FADE_FROM = 0.45;
const PANEL_AT = 0.9;
const CITY_LABELS = ['New York', 'Los Angeles'];
const GAME_DAY_KEY = 'desk-gameday';

/** A chip's place in the single resting stack, counted from the bottom. */
function chipStacked(layer: number, out: THREE.Vector3) {
  return out.set(0, CHIP_HEIGHT / 2 + layer * CHIP_HEIGHT, 0);
}

/** A chip's place once the stack is cut: the bottom half left, the top half right. */
function chipCut(layer: number, out: THREE.Vector3) {
  return out.set(
    layer < 3 ? -CHIP_GAP : CHIP_GAP,
    CHIP_HEIGHT / 2 + (layer % 3) * CHIP_HEIGHT,
    0,
  );
}

const easeInOut = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    bg: token('--bg'),
    subtle: token('--bg-subtle'),
    text: token('--text'),
    muted: token('--text-muted'),
    rule: token('--rule'),
    accent: token('--accent'),
  };
}

function isDarkTheme() {
  const explicit = document.documentElement.dataset.theme;
  return (explicit ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
}

/** True when today, in Los Angeles, is a USC game day. */
function isGameDayToday() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
  return gameDays.includes(today);
}

/** The visitor's own game day choice for this visit, if they made one. */
function storedGameDay(): boolean | null {
  try {
    const value = sessionStorage.getItem(GAME_DAY_KEY);
    return value === null ? null : value === 'on';
  } catch {
    return null;
  }
}

export function mount(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.desk-stage')!;
  const canvas = stage.querySelector('canvas')!;
  const labelEl = stage.querySelector<HTMLElement>('.desk-label')!;
  const noteEl = stage.querySelector<HTMLElement>('.desk-note')!;
  const notes = [...noteEl.querySelectorAll<HTMLElement>('[data-note]')];
  const panelEl = stage.querySelector<HTMLElement>('.desk-panel')!;
  const closeEl = stage.querySelector<HTMLButtonElement>('.desk-close')!;
  const panels = [...stage.querySelectorAll<HTMLElement>('[data-panel]')];
  const buttons = new Map(
    [...root.querySelectorAll<HTMLButtonElement>('[data-object]')].map((b) => [b.dataset.object!, b]),
  );
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  } catch {
    // No WebGL after all: fall back to the plain homepage.
    document.documentElement.classList.remove('desk-on');
    return;
  }
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const sky = new THREE.HemisphereLight(0xffffff, 0x6a6560, 1.7);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-1.5, 3, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4 });
  sun.shadow.bias = -0.0005;
  // The glow of the monitor, only noticeable once the room lights are off.
  const glow = new THREE.PointLight(0xdfe8ff, 0, 2.5);
  glow.position.set(0, 1.15, 0.25);
  scene.add(sky, sun, glow);

  setScreenSource(root);
  const room = buildRoom(scene, () => (dirty = true));
  const { screens, chips, pad, sticks, mug, banana, breathers, blind, toggle } = room;
  scene.updateMatrixWorld(true);
  let dirty = true;
  let cityIndex = 0;
  /** The desk lamp: on with the room lights off, unless the visitor flips it. */
  let lampOn = false;
  /** Displays whose drawing is out of date; the render loop redraws them. */
  const stale = new Set<string>();
  const redrawScreens = () => [...screens.keys()].forEach((id) => stale.add(id));

  // --- theme -----------------------------------------------------------
  // The light switch and the site's theme button are the same control. In
  // the dark theme the room lights go off, the screens carry the scene, and
  // night falls outside the window.
  function applyTheme() {
    const dark = isDarkTheme();
    sky.intensity = dark ? 0.22 : 1.7;
    sun.intensity = dark ? 0.25 : 1.5;
    room.wall.material.emissiveIntensity = dark ? 0 : 0.22;
    sun.color.set(dark ? 0xa9b8ff : 0xffffff);
    glow.intensity = dark ? 1.2 : 0;
    toggle.position.y = dark ? -0.015 : 0.015;
    room.setView(cityIndex, dark);
    lampOn = dark;
    room.setLamp(lampOn);
    redrawScreens();
    dirty = true;
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  // --- camera ----------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(VFOV, 1.6, 0.1, 30);
  const homePos = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camTarget = CAM_TARGET.clone();
  const goalPos = new THREE.Vector3();
  const goalTarget = CAM_TARGET.clone();
  /** A timed flight from one view to another, when one is under way. */
  const flight = { start: 0, fromPos: new THREE.Vector3(), fromTarget: new THREE.Vector3() };
  function fly() {
    flight.start = performance.now();
    flight.fromPos.copy(camPos);
    flight.fromTarget.copy(camTarget);
  }
  const offset = new THREE.Vector2();
  /** Id of the screen the camera is zoomed into, if any. */
  let zoomed: string | null = null;
  let panelShown = false;
  let framed = false;
  const isCompact = () => stage.clientWidth < COMPACT_WIDTH;

  /** Backs the camera off just far enough to fit the scene in this viewport. */
  function frameHome() {
    const tan = Math.tan(THREE.MathUtils.degToRad(VFOV) / 2);
    const halfWidth = isCompact() ? FRAME.compactHalfWidth : FRAME.halfWidth;
    const distance = Math.max(halfWidth / (tan * camera.aspect), FRAME.halfHeight / tan);
    homePos.copy(CAM_TARGET).addScaledVector(CAM_DIR, distance);
  }

  /** Aims the camera straight at a screen, close enough to fill the view. */
  function frameScreen(id: string) {
    const { anchor, width, height } = screens.get(id)!;
    const center = anchor.getWorldPosition(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(anchor.matrixWorld);
    const tan = Math.tan(THREE.MathUtils.degToRad(VFOV) / 2);
    const distance = Math.max(height / 2 / tan, width / 2 / (tan * camera.aspect)) / SCREEN_FILL;
    goalTarget.copy(center);
    goalPos.copy(center).addScaledVector(normal, distance);
  }

  /** Where a point in an object's own space lands on the stage, in pixels. */
  function toStage(object: THREE.Object3D, point: THREE.Vector3) {
    object.localToWorld(point).project(camera);
    point.x = ((point.x + 1) / 2) * stage.clientWidth;
    point.y = ((1 - point.y) / 2) * stage.clientHeight;
    return point;
  }

  /**
   * Redraws out-of-date displays from their pages. Each page is laid out at
   * the size it opens at, drawn and hidden again within one task, so it is
   * never seen. Phones draw the desktop layout, not the stacked one.
   */
  function drawStale() {
    const palette = readPalette();
    for (const id of stale) {
      const screen = screens.get(id)!;
      const aspect = screen.width / screen.height;
      const opensAt = SCREEN_FILL * Math.min(stage.clientWidth, stage.clientHeight * aspect);
      const width = isCompact() ? 1200 : opensAt;
      for (const panel of panels) panel.hidden = panel.dataset.panel !== id;
      panelEl.dataset.mode = 'screen';
      Object.assign(panelEl.style, { left: '0', top: '0', width: `${width}px`, height: `${width / aspect}px` });
      panelEl.hidden = false;
      screen.repaint(palette);
      panelEl.hidden = true;
      panelEl.style.cssText = '';
    }
    stale.clear();
    dirty = true;
  }

  /** The zoomed screen's outline on the stage, as seen by `cam`. */
  function screenRect(cam: THREE.Camera) {
    const { anchor, width, height } = screens.get(zoomed!)!;
    const corner = new THREE.Vector3();
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      anchor.localToWorld(corner.set((sx * width) / 2, (sy * height) / 2, 0)).project(cam);
      xs.push(((corner.x + 1) / 2) * stage.clientWidth);
      ys.push(((1 - corner.y) / 2) * stage.clientHeight);
    }
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  }

  /**
   * Lays the panel over the zoomed screen. The panel keeps the size it will
   * have when the camera lands, so its text is laid out once; on the way in
   * a transform follows the display, which costs no layout.
   */
  const landed = new THREE.PerspectiveCamera();
  let panelBox = '';
  function placeScreenPanel() {
    landed.copy(camera);
    landed.position.copy(goalPos);
    landed.lookAt(goalTarget);
    landed.updateMatrixWorld();
    const goal = screenRect(landed);
    const box = `${goal.left}|${goal.top}|${goal.width}|${goal.height}`;
    if (box !== panelBox) {
      panelBox = box;
      Object.assign(panelEl.style, {
        left: `${goal.left}px`,
        top: `${goal.top}px`,
        width: `${goal.width}px`,
        height: `${goal.height}px`,
      });
    }
    const now = screenRect(camera);
    const dx = now.left - goal.left;
    const dy = now.top - goal.top;
    const kx = now.width / goal.width;
    const ky = now.height / goal.height;
    const settled = Math.abs(dx) + Math.abs(dy) < 0.5 && Math.abs(kx - 1) + Math.abs(ky - 1) < 0.002;
    panelEl.style.transform = settled ? '' : `translate(${dx}px, ${dy}px) scale(${kx}, ${ky})`;
  }

  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setPixelRatio(1 / (w < COMPACT_WIDTH ? COMPACT_PIXEL_SIZE : PIXEL_SIZE));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    root.toggleAttribute('data-compact', isCompact());
    // The screens lay out differently at a new size.
    redrawScreens();
    frameHome();
    if (zoomed) frameScreen(zoomed);
    else goalPos.copy(homePos);
    if (!framed) {
      // First layout: start at the home view instead of flying in.
      camPos.copy(goalPos);
      framed = true;
    }
    dirty = true;
  }).observe(stage);

  // --- picking ---------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerInside = false;

  /** Id of the clickable object under the pointer. Plain objects occlude. */
  function pick(): string | null {
    raycaster.setFromCamera(pointer, camera);
    for (const hit of raycaster.intersectObjects(scene.children, true)) {
      let id: string | null = null;
      let visible = true;
      for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) {
        if (!o.visible) visible = false;
        id ??= o.userData.id ?? null;
      }
      if (visible) return id;
    }
    return null;
  }

  function findGroup(id: string) {
    return scene.children.find((o) => o.userData.id === id);
  }

  // --- hover and labels ------------------------------------------------
  let hovered: string | null = null;
  let gameDay = false;

  function labelFor(id: string) {
    if (id === 'gameday') return (gameDay ? root.dataset.workdayLabel : root.dataset.gamedayLabel) ?? '';
    if (id === 'window') return CITY_LABELS[cityIndex];
    return buttons.get(id)?.dataset.label ?? '';
  }

  /** Keeps the visible label and the matching button's name in step. */
  function refreshLabel(id: string) {
    if (hovered === id) labelEl.textContent = labelFor(id);
    const button = buttons.get(id);
    if (!button) return;
    if (id === 'window') button.textContent = `${button.dataset.label}: ${CITY_LABELS[cityIndex]}`;
    else if (id === 'gameday') button.setAttribute('aria-pressed', String(gameDay));
  }

  function setGlow(id: string, on: boolean) {
    const accent = readPalette().accent;
    findGroup(id)?.traverse((o) => {
      const material = (o as THREE.Mesh).material;
      for (const m of Array.isArray(material) ? material : [material]) {
        if (m instanceof THREE.MeshLambertMaterial) {
          m.emissive.set(on ? accent : '#000');
          m.emissiveIntensity = on ? 0.4 : 1;
        }
      }
    });
  }

  function setHover(id: string | null) {
    if (id === hovered) return;
    if (hovered) setGlow(hovered, false);
    hovered = id;
    if (id) setGlow(id, true);
    canvas.style.cursor = id ? 'pointer' : '';
    labelEl.hidden = !id || id === noteId;
    if (id) labelEl.textContent = labelFor(id);
    // A note goes away when the pointer leaves its trinket and comes back.
    if (noteId) {
      if (id !== noteId) noteArmed = true;
      else if (noteArmed) hideNote();
    }
    dirty = true;
  }

  function trackPointer(event: PointerEvent | MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    labelEl.style.left = `${event.clientX - rect.left}px`;
    labelEl.style.top = `${event.clientY - rect.top}px`;
  }

  canvas.addEventListener('pointermove', (event) => {
    trackPointer(event);
    pointerInside = event.pointerType !== 'touch';
    setHover(zoomed || !pointerInside ? null : pick());
  });
  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
    setHover(null);
  });

  // --- notes -----------------------------------------------------------
  // A trinket's one-liner: a small bubble above the object that fades out
  // by itself after a few seconds.
  let noteId: string | null = null;
  let noteArmed = false;
  let noteTimer = 0;
  let cycleTimer = 0;

  function showNote(id: string) {
    const text = notes.find((n) => n.dataset.note === id);
    const target = findGroup(id);
    if (!text || !target) return;
    for (const n of notes) n.hidden = n !== text;
    // The dogs' photo is the jersey one on game day, when there is one.
    const swap = text.querySelector<HTMLImageElement>('img[data-src]');
    if (swap) {
      const jersey = gameDay && swap.dataset.gamedaySrc;
      swap.src = jersey ? swap.dataset.gamedaySrc! : swap.dataset.src!;
      swap.alt = (jersey ? swap.dataset.gamedayAlt : swap.dataset.alt) ?? '';
    }
    const bounds = new THREE.Box3().setFromObject(target);
    const top = bounds.getCenter(new THREE.Vector3());
    const bottom = top.clone();
    top.y = bounds.max.y;
    bottom.y = bounds.min.y;
    toStage(scene, top);
    toStage(scene, bottom);
    noteEl.style.left = `${clamp(top.x, 150, stage.clientWidth - 150)}px`;
    // Above the object, unless it sits high on the wall (the shelf, the
    // map, the cap) or the note would run off the top: then below, so it
    // never covers the animation.
    const below = top.y < stage.clientHeight * 0.35 || top.y - 18 - noteEl.offsetHeight < 8;
    noteEl.classList.toggle('below', below);
    noteEl.style.top = below ? `${bottom.y + 14}px` : `${Math.max(top.y - 18, 110)}px`;
    // Low in the room (the dogs): beside the object, so it stays in view.
    const beside = !below && bottom.y > stage.clientHeight * 0.6;
    noteEl.classList.toggle('beside', beside);
    if (beside) {
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
        toStage(scene, new THREE.Vector3(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z)),
      );
      const right = Math.max(...corners.map((c) => c.x));
      const middle = (top.y + bottom.y) / 2;
      noteEl.style.left = `${Math.min(right + 16, stage.clientWidth - noteEl.offsetWidth - 12)}px`;
      noteEl.style.top = `${clamp(middle, noteEl.offsetHeight / 2 + 8, stage.clientHeight - noteEl.offsetHeight / 2 - 8)}px`;
    }
    noteEl.classList.add('on');
    noteId = id;
    noteArmed = false;
    labelEl.hidden = true;
    clearTimeout(noteTimer);
    // Photos and video: a slideshow steps through its photos, a video plays.
    // Either way the note stays up long enough to see them.
    clearInterval(cycleTimer);
    const cycle = text.querySelector<HTMLImageElement>('img[data-cycle]');
    const video = text.querySelector('video');
    let stay = text.querySelector('img') ? NOTE_MS * 1.6 : NOTE_MS;
    if (cycle) {
      const slides = JSON.parse(cycle.dataset.cycle!) as { src: string; alt: string; label: string }[];
      const caption = text.querySelector('[data-cycle-label]');
      for (const slide of slides) new Image().src = slide.src;
      let i = 0;
      const show = () => {
        cycle.src = slides[i].src;
        cycle.alt = slides[i].alt;
        if (caption) caption.textContent = slides[i].label;
      };
      show();
      cycleTimer = window.setInterval(() => {
        i = (i + 1) % slides.length;
        show();
      }, CYCLE_MS);
      stay = slides.length * CYCLE_MS + 1200;
    }
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
      stay = NOTE_MS * 2.6;
    }
    noteTimer = window.setTimeout(hideNote, stay);
  }

  function hideNote() {
    clearTimeout(noteTimer);
    clearInterval(cycleTimer);
    for (const video of noteEl.querySelectorAll('video')) video.pause();
    noteEl.classList.remove('on');
    noteId = null;
  }

  // --- screens ---------------------------------------------------------
  /** The button to hand focus back to when a screen opened from the keyboard closes. */
  let returnFocus: HTMLElement | null = null;

  function showPanel() {
    panelEl.hidden = false;
    delete panelEl.dataset.arriving;
    panelEl.style.opacity = '';
    closeEl.hidden = false;
    panelShown = true;
    closeEl.focus({ preventScroll: true });
  }

  function openScreen(id: string) {
    hideNote();
    for (const panel of panels) panel.hidden = panel.dataset.panel !== id;
    panelEl.setAttribute('aria-label', labelFor(id));
    panelEl.style.cssText = '';
    // The panel appears once the camera arrives (see the render loop).
    zoomed = id;
    root.toggleAttribute('data-zoomed', true);
    frameScreen(id);
    fly();
    panelShown = false;
    panelBox = '';
    if (isCompact()) {
      // Phones: the screen opens as a full-page sheet straight away.
      panelEl.dataset.mode = 'sheet';
      document.documentElement.style.overflow = 'hidden';
      showPanel();
    } else {
      // Laid out now, invisible, and faded in as the camera lands.
      panelEl.dataset.mode = 'screen';
      panelEl.dataset.arriving = '';
      panelEl.style.opacity = '0';
      panelEl.hidden = false;
    }
    unpeek();
    setHover(null);
    dirty = true;
    if (id === 'personal') loadListening();
  }

  function closeScreen() {
    if (!zoomed) return;
    // Redraw the display with whatever the visitor left open on it.
    stale.add(zoomed);
    panelEl.hidden = true;
    delete panelEl.dataset.arriving;
    document.documentElement.style.overflow = '';
    closeEl.hidden = true;
    panelShown = false;
    zoomed = null;
    root.toggleAttribute('data-zoomed', false);
    goalPos.copy(homePos);
    goalTarget.copy(CAM_TARGET);
    fly();
    dirty = true;
    returnFocus?.focus({ preventScroll: true });
    returnFocus = null;
  }

  closeEl.addEventListener('click', closeScreen);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    hideNote();
    closeScreen();
  });

  // --- what I'm listening to --------------------------------------------
  // Live data comes from the Cloudflare Worker in worker/spotify, when one
  // is configured. Otherwise the music window keeps the top artists rendered
  // at build time, or stays hidden when there are none.
  let listeningLoaded = false;

  async function loadListening() {
    const endpoint = root.dataset.spotifyEndpoint;
    const box = stage.querySelector<HTMLElement>('[data-listening]');
    if (listeningLoaded || !endpoint || !box) return;
    listeningLoaded = true;
    try {
      const data = await (await fetch(endpoint)).json();
      if (data.state !== 'playing' && data.state !== 'recent') return;
      const label = data.state === 'playing' ? root.dataset.playingLabel : root.dataset.recentLabel;
      box.querySelector('[data-listening-label]')!.textContent = label ?? '';
      const text = `${data.track}, ${data.artists}`;
      const target = box.querySelector<HTMLElement>('[data-listening-text]')!;
      if (typeof data.url === 'string' && data.url.startsWith('https://open.spotify.com/')) {
        const link = document.createElement('a');
        link.href = data.url;
        link.textContent = text;
        target.replaceChildren(link);
      } else {
        target.textContent = text;
      }
      box.hidden = false;
    } catch {
      // Spotify is a nice-to-have. Keep whatever the page already shows.
    }
  }

  // --- chip shuffle ----------------------------------------------------
  // The stack is cut in two, then the halves are pushed back together so
  // the chips interleave into one stack again.
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  let shuffleStart = 0;
  chips.forEach((chip, layer) => chipStacked(layer, chip.position));

  /** Layer a chip lands on: the left half takes the even layers, the right the odd. */
  const riffle = (layer: number) => (layer < 3 ? layer * 2 : (layer - 3) * 2 + 1);

  function stepShuffle(now: number) {
    const t = Math.min((now - shuffleStart) / SHUFFLE_MS, 1);
    chips.forEach((chip, layer) => {
      if (t < 0.4) {
        const u = easeInOut(t / 0.4);
        chip.position.lerpVectors(chipStacked(layer, from), chipCut(layer, to), u);
        // The top half lifts clear of the bottom half on its way over.
        if (layer >= 3) chip.position.y += Math.sin(u * Math.PI) * 0.02;
      } else {
        const u = easeInOut(Math.max(0, (t - 0.5) / 0.5));
        chip.position.lerpVectors(chipCut(layer, from), chipStacked(riffle(layer), to), u);
      }
    });
    if (t === 1) {
      const next = chips.slice();
      chips.forEach((chip, layer) => (next[riffle(layer)] = chip));
      chips.splice(0, chips.length, ...next);
      shuffleStart = 0;
    }
  }

  // --- controller rumble -------------------------------------------------
  // The pad hops and shakes, sticks wiggling, like a rumble going off.
  let rumbleStart = 0;
  /** Shelf trinkets playing their animation, by id, with when each started. */
  const trinketStarts = new Map<string, number>();

  function stepRumble(now: number) {
    const t = Math.min((now - rumbleStart) / RUMBLE_MS, 1);
    const fade = 1 - t;
    pad.position.y = Math.sin(t * Math.PI) * 0.035;
    pad.rotation.z = Math.sin(t * 42) * 0.14 * fade;
    sticks.forEach((stick, i) => (stick.rotation.z = Math.sin(t * 24 + i * 2) * 0.6 * fade));
    if (t === 1) rumbleStart = 0;
  }

  // --- coffee and banana -------------------------------------------------
  // The mug lifts and tips for a sip while the banana rocks on its curve.
  let sipStart = 0;

  function stepSip(now: number) {
    const t = Math.min((now - sipStart) / SIP_MS, 1);
    const lift = easeInOut(Math.min(1, (t < 0.5 ? t : 1 - t) / 0.3));
    mug.position.y = lift * 0.1;
    mug.rotation.x = lift * 0.6;
    banana.rotation.y = Math.sin(t * Math.PI * 4) * 0.45 * (1 - t);
    banana.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.035 * (1 - t);
    if (t === 1) sipStart = 0;
  }

  // --- window blind ----------------------------------------------------
  // The blind drops, the city behind it changes, and it rolls back up.
  let blindStart = 0;
  let blindSwapped = false;

  function swapCity() {
    cityIndex = 1 - cityIndex;
    room.setView(cityIndex, isDarkTheme());
    refreshLabel('window');
    dirty = true;
  }

  function stepBlind(now: number) {
    const t = Math.min((now - blindStart) / BLIND_MS, 1);
    const closed = easeInOut(Math.min(1, (t < 0.5 ? t : 1 - t) / 0.42));
    blind.scale.y = BLIND_REST + (1 - BLIND_REST) * closed;
    if (t >= 0.5 && !blindSwapped) {
      blindSwapped = true;
      swapCity();
    }
    if (t === 1) {
      blindSwapped = false;
      blindStart = 0;
    }
  }

  // --- game day --------------------------------------------------------
  // On by default on USC game days. A visitor's own choice wins for the
  // rest of their visit.
  function setGameDay(on: boolean) {
    gameDay = on;
    room.dressForGameDay(on);
    root.toggleAttribute('data-gameday', on);
    const jacketButton = buttons.get('jacket');
    if (jacketButton) jacketButton.hidden = !on;
    if (!on && noteId === 'jacket') hideNote();
    refreshLabel('gameday');
    dirty = true;
  }
  setGameDay(storedGameDay() ?? isGameDayToday());

  /** The visitor's own choice, kept for the rest of the visit. */
  function chooseGameDay(on: boolean) {
    setGameDay(on);
    try {
      sessionStorage.setItem(GAME_DAY_KEY, on ? 'on' : 'off');
    } catch {
      // The choice just won't outlast this page.
    }
  }
  // The work laptop's terminal asks for it by event, so the screen stays open.
  root.addEventListener('desk:gameday', () => {
    chooseGameDay(!gameDay);
    root.dispatchEvent(new CustomEvent('desk:gameday-changed', { detail: gameDay }));
  });
  refreshLabel('window');

  // --- activation ------------------------------------------------------
  /** What happens when an object is clicked, tapped, or chosen from the keyboard. */
  // On phones the objects are small: tapping one (or its button below the
  // desk) brings the desk into view and leans the camera in while it does
  // its thing, then eases back.
  let peekTimer = 0;
  function peek(id: string) {
    if (!isCompact() || zoomed) return;
    const rect = stage.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const target = findGroup(id);
    if (!target || reducedMotion.matches || id === 'switch') return;
    const center = new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3());
    goalTarget.lerpVectors(CAM_TARGET, center, 0.85);
    goalPos.copy(goalTarget).addScaledVector(CAM_DIR, homePos.distanceTo(CAM_TARGET) * 0.5);
    fly();
    root.toggleAttribute('data-peek', true);
    clearTimeout(peekTimer);
    peekTimer = window.setTimeout(unpeek, NOTE_MS);
  }
  function unpeek() {
    clearTimeout(peekTimer);
    root.toggleAttribute('data-peek', false);
    if (zoomed || goalTarget.equals(CAM_TARGET)) return;
    goalPos.copy(homePos);
    goalTarget.copy(CAM_TARGET);
    fly();
    dirty = true;
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-intro-view]')) {
    button.addEventListener('click', () => {
      openScreen('monitor');
      root.querySelector<HTMLElement>(`.icons a[data-view="${button.dataset.introView}"]`)?.click();
      returnFocus = button;
    });
  }

  // Projects live on the work laptop: the monitor's icon, the About view's
  // link and the phone intro's button all go across the desk to it.
  for (const link of root.querySelectorAll<HTMLElement>('[data-open-screen]')) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const outside = !panelEl.contains(link);
      closeScreen();
      openScreen(link.dataset.openScreen!);
      if (outside) returnFocus = link;
    });
  }

  function activate(id: string) {
    const animate = !reducedMotion.matches;
    const now = performance.now();
    if (screens.has(id)) return openScreen(id);
    if (id !== 'photos') peek(id);
    if (room.trinkets.has(id)) {
      // Shelf and wall trinkets, the map and the dogs: each has its own animation.
      if (animate && !trinketStarts.has(id)) trinketStarts.set(id, now);
      showNote(id);
      dirty = true;
      return;
    }
    switch (id) {
      case 'gameday':
        chooseGameDay(!gameDay);
        return;
      case 'window':
        if (!animate) swapCity();
        else if (!blindStart) blindStart = now;
        return;
      case 'switch':
        document.getElementById('theme-toggle')?.click();
        return;
      case 'lamp':
        lampOn = !lampOn;
        room.setLamp(lampOn);
        dirty = true;
        return;
      case 'photos':
        // The photo strip opens the personal laptop with Photos in front.
        openScreen('personal');
        root.querySelector<HTMLButtonElement>('[data-dock="photos"]')?.click();
        return;
      case 'chips':
        if (animate && !shuffleStart) shuffleStart = now;
        break;
      case 'controller':
        if (animate && !rumbleStart) rumbleStart = now;
        break;
      case 'coffee':
        if (animate && !sipStart) sipStart = now;
        break;
    }
    showNote(id);
    dirty = true;
  }

  canvas.addEventListener('click', (event) => {
    if (zoomed) return closeScreen();
    trackPointer(event);
    const id = pick();
    if (id) activate(id);
    else {
      hideNote();
      unpeek();
    }
  });

  // Every object is also a real button, for keyboards, screen readers, and
  // small screens where the objects are hard to hit.
  for (const [id, button] of buttons) {
    button.addEventListener('click', () => {
      if (zoomed) closeScreen();
      activate(id);
      if (zoomed) returnFocus = button;
    });
    button.addEventListener('focus', () => {
      if (zoomed || !button.matches(':focus-visible')) return;
      const target = findGroup(id);
      if (!target) return;
      // Show the label beside the object, as hovering it would.
      const center = new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3());
      toStage(scene, center);
      labelEl.style.left = `${center.x}px`;
      labelEl.style.top = `${center.y}px`;
      setHover(id);
    });
    button.addEventListener('blur', () => setHover(null));
  }

  /** True while the idle warm-up below is using the panel. */
  let warming = false;

  // --- render loop -----------------------------------------------------
  // Draws only when something changed. The dogs' breathing is the one
  // constant motion, and it stops when the desk is off screen.
  let onScreen = true;
  new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting)).observe(stage);

  renderer.setAnimationLoop((now) => {
    if (!onScreen || !framed) return;
    if (stale.size && !zoomed && !warming) drawStale();
    const still = reducedMotion.matches;
    const follow = pointerInside && !zoomed && !still;
    const goalX = follow ? pointer.x * 0.14 : 0;
    const goalY = follow ? pointer.y * 0.07 : 0;
    if (Math.abs(goalX - offset.x) + Math.abs(goalY - offset.y) > 0.0005) {
      offset.x += (goalX - offset.x) * 0.06;
      offset.y += (goalY - offset.y) * 0.06;
      dirty = true;
    }

    let progress = 1;
    if (flight.start) {
      // Timed and eased, so it is quick and lands on time.
      progress = still ? 1 : Math.min((now - flight.start) / MOVE_MS, 1);
      const e = 1 - (1 - progress) ** 3;
      camPos.lerpVectors(flight.fromPos, goalPos, e);
      camTarget.lerpVectors(flight.fromTarget, goalTarget, e);
      if (progress === 1) flight.start = 0;
      dirty = true;
    }
    const travel = camPos.distanceTo(goalPos) + camTarget.distanceTo(goalTarget);
    if (!flight.start && travel > 0.0005) {
      // Small corrections, such as after a resize.
      const ease = still ? 1 : 0.1;
      camPos.lerp(goalPos, ease);
      camTarget.lerp(goalTarget, ease);
      dirty = true;
    }

    const running: [number, (now: number) => void][] = [
      [shuffleStart, stepShuffle],
      [blindStart, stepBlind],
      [rumbleStart, stepRumble],
      [sipStart, stepSip],
    ];
    for (const [start, step] of running) {
      if (!start) continue;
      step(now);
      dirty = true;
    }
    for (const [id, start] of trinketStarts) {
      const trinket = room.trinkets.get(id)!;
      const t = Math.min((now - start) / trinket.ms, 1);
      trinket.step(t);
      if (t === 1) trinketStarts.delete(id);
      dirty = true;
    }
    if (!still && !zoomed) {
      // Slow, sleeping breaths, slightly out of step with each other.
      breathers.forEach((torso, i) => {
        const breath = 1 + 0.035 * Math.sin(now / 1000 / (1.4 + i * 0.25) + i * 2);
        torso.scale.set(1, breath, 1 + (breath - 1) / 2);
      });
      dirty = true;
    }

    if (!dirty) return;
    dirty = false;
    camera.position.set(camPos.x + offset.x, camPos.y + offset.y, camPos.z);
    camera.lookAt(camTarget);
    renderer.render(scene, camera);

    if (zoomed && panelEl.dataset.mode === 'screen') {
      placeScreenPanel();
      if (!panelShown) panelEl.style.opacity = String(clamp((progress - FADE_FROM) / (PANEL_AT - FADE_FROM), 0, 1));
      if (!panelShown && progress >= PANEL_AT) showPanel();
    }
  });

  // --- warm-up ---------------------------------------------------------
  // The first time a screen's page is drawn, the browser lays it out, loads
  // its fonts and decodes its photos, which used to stall the first zoom.
  // Do that once, invisibly, while the desk sits idle.
  const idle = (fn: () => void) =>
    'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500);
  const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  idle(async () => {
    warming = true;
    for (const panel of panels) {
      if (zoomed) break;
      for (const other of panels) other.hidden = other !== panel;
      panelEl.dataset.mode = 'screen';
      Object.assign(panelEl.style, { left: '0', top: '0', width: '80%', height: '80%', opacity: '0.01' });
      panelEl.dataset.arriving = '';
      panelEl.hidden = false;
      for (const img of panel.querySelectorAll('img')) img.decode?.().catch(() => {});
      await frame();
      if (zoomed) break;
      panelEl.hidden = true;
      delete panelEl.dataset.arriving;
      panelEl.style.cssText = '';
    }
    warming = false;
    // Fonts and photos are in now.
    redrawScreens();
  });

  root.toggleAttribute('data-ready', true);
}
