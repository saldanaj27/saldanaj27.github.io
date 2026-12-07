// Greybox of the desk homepage (design/DESK-PLAN.md).
// Plain boxes in the right places, a camera with slight pointer movement,
// hover highlight, and click to open a panel. Clicking a screen zooms the
// camera in and lays the panel over that screen. The panel content lives in
// Desk.astro; this file only builds the scene and wires the input.
import * as THREE from 'three';

type V3 = [number, number, number];
type Screen = { anchor: THREE.Object3D; width: number; height: number };

/** Height of the desk surface. Units are roughly meters. */
const T = 0.74;
const CAM_POS = new THREE.Vector3(-0.15, 2.15, 3.25);
const CAM_TARGET = new THREE.Vector3(-0.15, 0.68, 0.1);
/** Horizontal field of view, held constant so narrow screens keep the room in frame. */
const HFOV = THREE.MathUtils.degToRad(50);
/** How much of the view a zoomed screen fills. */
const SCREEN_FILL = 0.86;

const CHIP_HEIGHT = 0.006;
const CHIP_GAP = 0.026;
const SHUFFLE_MS = 1100;
/** How much of the window the blind covers when rolled up. */
const BLIND_REST = 0.04;
const BLIND_MS = 1300;
const CITY_LABELS = ['New York', 'Los Angeles'];

function solid(color: number) {
  return new THREE.MeshLambertMaterial({ color });
}

function box(parent: THREE.Object3D, size: V3, pos: V3, color: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), solid(color));
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(parent: THREE.Object3D, radius: number, height: number, pos: V3, color: number) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 24),
    solid(color),
  );
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Unlit box, for the view through the window. */
function flat(parent: THREE.Object3D, size: V3, pos: V3, color: number) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshBasicMaterial({ color }),
  );
  mesh.position.set(...pos);
  parent.add(mesh);
  return mesh;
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
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  mesh.position.set(...pos);
  parent.add(mesh);
}

/** Marks the face of a display so the camera can frame it. */
function screenAnchor(parent: THREE.Object3D, pos: V3, width: number, height: number): Screen {
  const anchor = new THREE.Object3D();
  anchor.position.set(...pos);
  parent.add(anchor);
  return { anchor, width, height };
}

/** Base slab with a screen hinged at the back edge. */
function laptop(parent: THREE.Object3D, width: number, depth: number, body: number) {
  const g = new THREE.Group();
  box(g, [width, 0.015, depth], [0, 0.0075, 0], body);
  const lid = new THREE.Group();
  lid.position.set(0, 0.015, -depth / 2);
  lid.rotation.x = -0.3;
  const height = depth * 0.95;
  box(lid, [width, height, 0.01], [0, height / 2, 0], body);
  box(lid, [width * 0.94, height * 0.9, 0.002], [0, height / 2, 0.006], 0xf2f5f7);
  const screen = screenAnchor(lid, [0, height / 2, 0.008], width * 0.94, height * 0.9);
  g.add(lid);
  parent.add(g);
  return { body: g, screen };
}

/**
 * One window, two cities. It shows New York until the blind is pulled, which
 * swaps the view to Los Angeles (see the blind animation in mount).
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
  flat(ny, [0.74, 0.6, 0.004], [0, 0, 0.012], 0x9cc4e4);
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
  flat(la, [0.74, 0.6, 0.004], [0, 0, 0.012], 0xf4b183);
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(0.06, 32),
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

  return { cities: [ny, la], blind };
}

function buildRoom(scene: THREE.Scene) {
  const screens = new Map<string, Screen>();

  // Room shell: gray-green wall, dark carpet.
  box(scene, [3.1, 0.02, 1.7], [-0.1, -0.01, 0.4], 0x3b3c42).castShadow = false;
  box(scene, [3.1, 1.6, 0.02], [-0.1, 0.8, -0.45], 0xb7bcae).castShadow = false;
  const { cities, blind } = buildWindow(scene);

  // Standing desk.
  box(scene, [1.5, 0.03, 0.75], [0, T - 0.015, 0], 0xf1efea);
  box(scene, [0.07, T - 0.03, 0.6], [-0.6, (T - 0.03) / 2, 0], 0xe6e4df);
  box(scene, [0.07, T - 0.03, 0.6], [0.6, (T - 0.03) / 2, 0], 0xe6e4df);

  // Work laptop, raised on a stand, angled inward.
  const work = group(scene, [-0.5, T, -0.1], 0.35, 'work');
  box(work, [0.26, 0.11, 0.2], [0, 0.055, -0.01], 0xc4c6c8);
  const workLaptop = laptop(work, 0.36, 0.25, 0x8d8f93);
  workLaptop.body.position.y = 0.125;
  workLaptop.body.rotation.x = 0.14;
  screens.set('work', workLaptop.screen);

  // Monitor, split into two windows.
  const monitor = group(scene, [0.03, T, -0.22], 0, 'monitor');
  box(monitor, [0.24, 0.015, 0.18], [0, 0.0075, 0], 0x1c1c1f);
  box(monitor, [0.05, 0.2, 0.04], [0, 0.11, -0.03], 0x1c1c1f);
  box(monitor, [0.62, 0.37, 0.03], [0, 0.33, 0], 0x1c1c1f);
  box(monitor, [0.29, 0.33, 0.002], [-0.148, 0.335, 0.016], 0xf2f5f7);
  box(monitor, [0.29, 0.33, 0.002], [0.148, 0.335, 0.016], 0xdde3e8);
  screens.set('monitor', screenAnchor(monitor, [0, 0.335, 0.018], 0.586, 0.33));

  // Personal laptop, flat on the desk, angled inward.
  const personal = group(scene, [0.55, T, 0], -0.35, 'personal');
  screens.set('personal', laptop(personal, 0.31, 0.21, 0x2c2b33).screen);

  // Controller, with the pen cup behind it.
  const controller = group(scene, [0.29, T, -0.02], 0.25, 'controller');
  box(controller, [0.15, 0.045, 0.1], [0, 0.0225, 0], 0x18181b);
  hitArea(controller, [0.19, 0.08, 0.14], [0, 0.04, 0]);
  cyl(scene, 0.04, 0.1, [0.31, T + 0.05, -0.24], 0x6d7f8c);

  // Coffee and banana.
  const coffee = group(scene, [-0.13, T, 0], 0, 'coffee');
  cyl(coffee, 0.045, 0.09, [0, 0.045, 0], 0xf0eeea);
  box(coffee, [0.045, 0.05, 0.012], [-0.055, 0.045, 0], 0xf0eeea);
  const banana = box(coffee, [0.19, 0.03, 0.035], [0.14, 0.015, 0.1], 0xe6c84a);
  banana.rotation.y = -0.15;

  // Gum, keyboard, mouse pad and mouse.
  box(scene, [0.08, 0.015, 0.05], [0.2, T + 0.0075, 0.12], 0xc9dbe0);
  box(scene, [0.28, 0.012, 0.11], [0, T + 0.006, 0.25], 0xfafafa);
  const pad = cyl(scene, 0.12, 0.006, [0.43, T + 0.003, 0.25], 0x141416);
  pad.scale.z = 1.3;
  box(scene, [0.055, 0.025, 0.1], [0.47, T + 0.0185, 0.27], 0xfafafa);

  // Poker chips on the pad, kept as one stack until they are shuffled.
  const chipGroup = group(scene, [0.37, T + 0.006, 0.17], 0, 'chips');
  const chips: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    chips.push(cyl(chipGroup, 0.022, CHIP_HEIGHT, [0, 0, 0], i < 3 ? 0x2b4fa8 : 0xf5f5f5));
  }
  hitArea(chipGroup, [0.13, 0.07, 0.08], [0, 0.035, 0]);

  // Dog bed, tucked beside the desk. Coco is the larger one.
  const dogs = group(scene, [-1.14, 0, 0.22], 0.3, 'dogs');
  cyl(dogs, 0.38, 0.1, [0, 0.05, 0], 0xc8a682);
  box(dogs, [0.36, 0.16, 0.2], [-0.06, 0.18, -0.08], 0x8a4a2e);
  box(dogs, [0.12, 0.12, 0.12], [0.19, 0.21, -0.08], 0x7d7873);
  box(dogs, [0.25, 0.12, 0.15], [0.05, 0.16, 0.14], 0xeadbbd);
  box(dogs, [0.09, 0.09, 0.09], [0.225, 0.18, 0.14], 0xeadbbd);
  const jerseys = new THREE.Group();
  box(jerseys, [0.22, 0.17, 0.21], [-0.02, 0.18, -0.08], 0x990000);
  box(jerseys, [0.02, 0.173, 0.213], [-0.11, 0.18, -0.08], 0xffcc00);
  box(jerseys, [0.15, 0.13, 0.16], [0.07, 0.16, 0.14], 0x990000);
  box(jerseys, [0.015, 0.133, 0.163], [0.01, 0.16, 0.14], 0xffcc00);
  jerseys.visible = false;
  dogs.add(jerseys);

  // Light switch on the wall, wired to the site's light and dark themes.
  const lightSwitch = group(scene, [-0.52, 1.32, -0.44], 0, 'switch');
  box(lightSwitch, [0.08, 0.12, 0.015], [0, 0, 0.0075], 0xf4f4f2);
  const toggle = box(lightSwitch, [0.025, 0.04, 0.02], [0, 0.015, 0.02], 0xd6d3cc);
  hitArea(lightSwitch, [0.14, 0.18, 0.04], [0, 0, 0.02]);

  // Game day button on the wall. It brings out the jacket and the jerseys.
  const gameday = group(scene, [0.68, 1.3, -0.44], 0, 'gameday');
  box(gameday, [0.16, 0.16, 0.02], [0, 0, 0.01], 0xe6e4df);
  const cap = cyl(gameday, 0.05, 0.03, [0, 0, 0.035], 0x8c8c8c);
  cap.rotation.x = Math.PI / 2;

  const jacket = group(scene, [1.08, 1.05, -0.44], 0, 'jacket');
  box(jacket, [0.5, 0.55, 0.05], [0, 0, 0.035], 0x990000);
  box(jacket, [0.5, 0.03, 0.052], [0, 0.18, 0.035], 0xffcc00);
  jacket.visible = false;

  return { screens, chips, cap, gameDayItems: [jacket, jerseys], cities, blind, toggle };
}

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

export function mount(stage: HTMLElement) {
  const canvas = stage.querySelector('canvas')!;
  const labelEl = stage.querySelector<HTMLElement>('.desk-label')!;
  const panelEl = stage.querySelector<HTMLElement>('.desk-panel')!;
  const closeEl = stage.querySelector<HTMLButtonElement>('.desk-close')!;
  const panels = [...stage.querySelectorAll<HTMLElement>('[data-panel]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    // No WebGL. The stage stays hidden and the plain homepage shows.
    return;
  }
  stage.hidden = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x555560, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-1.5, 3, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const { screens, chips, cap, gameDayItems, cities, blind, toggle } = buildRoom(scene);
  scene.updateMatrixWorld(true);

  // --- camera ----------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 20);
  const camPos = CAM_POS.clone();
  const camTarget = CAM_TARGET.clone();
  const goalPos = CAM_POS.clone();
  const goalTarget = CAM_TARGET.clone();
  const offset = new THREE.Vector2();
  /** Id of the screen the camera is zoomed into, if any. */
  let zoomed: string | null = null;
  let panelShown = false;
  let dirty = true;

  /** Aims the camera straight at a screen, close enough to fill the view. */
  function frameScreen(id: string) {
    const { anchor, width, height } = screens.get(id)!;
    const center = anchor.getWorldPosition(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(anchor.matrixWorld);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const distance = Math.max(height / 2 / tan, width / 2 / (tan * camera.aspect)) / SCREEN_FILL;
    goalTarget.copy(center);
    goalPos.copy(center).addScaledVector(normal, distance);
  }

  /** Lays the panel over the zoomed screen's outline. */
  function placeScreenPanel() {
    const { anchor, width, height } = screens.get(zoomed!)!;
    const { clientWidth: w, clientHeight: h } = stage;
    const corner = new THREE.Vector3();
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      corner.set((sx * width) / 2, (sy * height) / 2, 0);
      anchor.localToWorld(corner).project(camera);
      xs.push(((corner.x + 1) / 2) * w);
      ys.push(((1 - corner.y) / 2) * h);
    }
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    Object.assign(panelEl.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${Math.max(...xs) - left}px`,
      height: `${Math.max(...ys) - top}px`,
    });
  }

  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(HFOV / 2) / camera.aspect));
    camera.updateProjectionMatrix();
    if (zoomed) frameScreen(zoomed);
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

  // --- hover -----------------------------------------------------------
  let hovered: string | null = null;
  let gameDay = false;

  function labelFor(id: string) {
    if (id === 'gameday') {
      return (gameDay ? stage.dataset.workdayLabel : stage.dataset.gamedayLabel) ?? '';
    }
    if (id === 'window') return CITY_LABELS[cityIndex];
    if (id === 'switch') return stage.dataset.switchLabel ?? '';
    return panels.find((p) => p.dataset.panel === id)?.dataset.label ?? '';
  }

  function setGlow(id: string, on: boolean) {
    const accent = getComputedStyle(stage).getPropertyValue('--accent').trim();
    findGroup(id)?.traverse((o) => {
      const material = (o as THREE.Mesh).material;
      if (material instanceof THREE.MeshLambertMaterial) {
        material.emissive.set(on ? accent : '#000');
        material.emissiveIntensity = on ? 0.45 : 1;
      }
    });
  }

  function setHover(id: string | null) {
    if (id === hovered) return;
    if (hovered) setGlow(hovered, false);
    hovered = id;
    if (id) setGlow(id, true);
    canvas.style.cursor = id ? 'pointer' : '';
    labelEl.hidden = !id;
    if (id) labelEl.textContent = labelFor(id);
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
    setHover(zoomed ? null : pick());
  });
  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
    setHover(null);
  });

  // --- panels ----------------------------------------------------------
  function showPanel() {
    panelEl.hidden = false;
    panelShown = true;
    closeEl.focus({ preventScroll: true });
  }

  function openPanel(id: string) {
    for (const panel of panels) panel.hidden = panel.dataset.panel !== id;
    panelEl.style.cssText = '';
    if (screens.has(id)) {
      // The panel appears once the camera arrives (see the render loop).
      zoomed = id;
      stage.toggleAttribute('data-zoomed', true);
      frameScreen(id);
      panelEl.dataset.mode = 'screen';
      panelEl.hidden = true;
      panelShown = false;
      closeEl.textContent = 'Back to desk';
      setHover(null);
      dirty = true;
    } else {
      panelEl.dataset.mode = 'note';
      closeEl.textContent = 'Close';
      showPanel();
    }
  }

  function closePanel() {
    panelEl.hidden = true;
    panelShown = false;
    if (zoomed) {
      zoomed = null;
      stage.toggleAttribute('data-zoomed', false);
      goalPos.copy(CAM_POS);
      goalTarget.copy(CAM_TARGET);
      dirty = true;
    }
  }

  closeEl.addEventListener('click', closePanel);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePanel();
  });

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

  // --- window blind ----------------------------------------------------
  // The blind drops, the city behind it changes, and it rolls back up.
  let blindStart = 0;
  let cityIndex = 0;

  function swapCity() {
    cityIndex = 1 - cityIndex;
    cities.forEach((city, i) => (city.visible = i === cityIndex));
    if (hovered === 'window') labelEl.textContent = labelFor('window');
  }

  function stepBlind(now: number) {
    const t = Math.min((now - blindStart) / BLIND_MS, 1);
    const closed = easeInOut(Math.min(1, (t < 0.5 ? t : 1 - t) / 0.42));
    blind.scale.y = BLIND_REST + (1 - BLIND_REST) * closed;
    if (t >= 0.5 && blindStart > 0 && !blind.userData.swapped) {
      blind.userData.swapped = true;
      swapCity();
    }
    if (t === 1) {
      blind.userData.swapped = false;
      blindStart = 0;
    }
  }

  // --- light switch ----------------------------------------------------
  // Drives the site's own theme button, so the two never disagree.
  const themeButton = document.getElementById('theme-toggle');
  const isDark = () =>
    (document.documentElement.dataset.theme ??
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  const setToggle = () => {
    toggle.position.y = isDark() ? -0.015 : 0.015;
    dirty = true;
  };
  setToggle();
  themeButton?.addEventListener('click', () => queueMicrotask(setToggle));

  canvas.addEventListener('click', (event) => {
    if (zoomed) return closePanel();
    trackPointer(event);
    const id = pick();
    switch (id) {
      case null:
        return closePanel();
      case 'gameday':
        gameDay = !gameDay;
        for (const item of gameDayItems) item.visible = gameDay;
        (cap.material as THREE.MeshLambertMaterial).color.set(gameDay ? 0x990000 : 0x8c8c8c);
        if (!gameDay && !panels.find((p) => p.dataset.panel === 'jacket')?.hidden) closePanel();
        if (hovered === 'gameday') labelEl.textContent = labelFor('gameday');
        dirty = true;
        return;
      case 'window':
        if (reducedMotion.matches) swapCity();
        else if (!blindStart) blindStart = performance.now();
        dirty = true;
        return;
      case 'switch':
        themeButton?.click();
        return;
      case 'chips':
        if (!shuffleStart && !reducedMotion.matches) shuffleStart = performance.now();
    }
    openPanel(id);
  });

  // --- render loop -----------------------------------------------------
  // Only draws when something changed, so an idle desk costs nothing.
  renderer.setAnimationLoop((now) => {
    const still = reducedMotion.matches;
    const follow = pointerInside && !zoomed && !still;
    const goalX = follow ? pointer.x * 0.14 : 0;
    const goalY = follow ? pointer.y * 0.07 : 0;
    if (Math.abs(goalX - offset.x) + Math.abs(goalY - offset.y) > 0.0005) {
      offset.x += (goalX - offset.x) * 0.06;
      offset.y += (goalY - offset.y) * 0.06;
      dirty = true;
    }

    const travel = camPos.distanceTo(goalPos) + camTarget.distanceTo(goalTarget);
    if (travel > 0.0005) {
      const ease = still ? 1 : 0.1;
      camPos.lerp(goalPos, ease);
      camTarget.lerp(goalTarget, ease);
      dirty = true;
    }

    if (shuffleStart) {
      stepShuffle(now);
      dirty = true;
    }
    if (blindStart) {
      stepBlind(now);
      dirty = true;
    }

    if (!dirty) return;
    dirty = false;
    camera.position.set(camPos.x + offset.x, camPos.y + offset.y, camPos.z);
    camera.lookAt(camTarget);
    renderer.render(scene, camera);

    if (zoomed) {
      placeScreenPanel();
      if (!panelShown && camPos.distanceTo(goalPos) < 0.03) showPanel();
    }
  });
}
