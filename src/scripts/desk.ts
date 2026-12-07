// Greybox of the desk homepage (design/DESK-PLAN.md, task 1).
// Plain boxes in the right places, a fixed camera with slight pointer
// movement, hover highlight, and click to open a panel. The panel content
// lives in Desk.astro; this file only builds the scene and wires the input.
import * as THREE from 'three';

type V3 = [number, number, number];

/** Height of the desk surface. Units are roughly meters. */
const T = 0.74;
const CAM_POS = new THREE.Vector3(-0.2, 2.25, 3.05);
const CAM_TARGET = new THREE.Vector3(-0.2, 0.52, 0.2);
/** Horizontal field of view, held constant so narrow screens keep the room in frame. */
const HFOV = THREE.MathUtils.degToRad(50);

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
  g.add(lid);
  parent.add(g);
  return g;
}

function buildRoom(scene: THREE.Scene) {
  // Room shell: gray-green wall, dark carpet.
  box(scene, [2.9, 0.02, 1.9], [-0.2, -0.01, 0.5], 0x3b3c42).castShadow = false;
  box(scene, [2.9, 1.9, 0.02], [-0.2, 0.95, -0.45], 0xb7bcae).castShadow = false;

  // Standing desk, nightstand at left, console underneath.
  box(scene, [1.5, 0.03, 0.75], [0, T - 0.015, 0], 0xf1efea);
  box(scene, [0.07, T - 0.03, 0.6], [-0.6, (T - 0.03) / 2, 0], 0xe6e4df);
  box(scene, [0.07, T - 0.03, 0.6], [0.6, (T - 0.03) / 2, 0], 0xe6e4df);
  box(scene, [0.5, 0.6, 0.45], [-1.1, 0.3, -0.2], 0xecebe6);
  cyl(scene, 0.035, 0.11, [-1.0, 0.655, -0.12], 0xcfd8dc);
  box(scene, [0.07, 0.28, 0.15], [0.42, 0.14, -0.05], 0xf4f4f2);

  // Work laptop, raised on a stand, angled inward.
  const work = group(scene, [-0.5, T, -0.1], 0.35, 'work');
  box(work, [0.26, 0.11, 0.2], [0, 0.055, -0.01], 0xc4c6c8);
  const workLaptop = laptop(work, 0.36, 0.25, 0x8d8f93);
  workLaptop.position.y = 0.125;
  workLaptop.rotation.x = 0.14;

  // Monitor, split into two windows.
  const monitor = group(scene, [0.03, T, -0.22], 0, 'monitor');
  box(monitor, [0.24, 0.015, 0.18], [0, 0.0075, 0], 0x1c1c1f);
  box(monitor, [0.05, 0.2, 0.04], [0, 0.11, -0.03], 0x1c1c1f);
  box(monitor, [0.62, 0.37, 0.03], [0, 0.33, 0], 0x1c1c1f);
  box(monitor, [0.29, 0.33, 0.002], [-0.148, 0.335, 0.016], 0xf2f5f7);
  box(monitor, [0.29, 0.33, 0.002], [0.148, 0.335, 0.016], 0xdde3e8);

  // Personal laptop, flat on the desk, angled inward.
  const personal = group(scene, [0.55, T, 0], -0.35, 'personal');
  laptop(personal, 0.31, 0.21, 0x2c2b33);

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

  // Poker chips on the pad.
  const chips = group(scene, [0.37, T + 0.006, 0.17], 0, 'chips');
  const stack = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    cyl(stack, 0.02, 0.004, [0, 0.002 + i * 0.004, 0], i % 2 ? 0xf5f5f5 : 0x2b4fa8);
  }
  chips.add(stack);
  hitArea(chips, [0.08, 0.06, 0.08], [0, 0.03, 0]);

  // Dog bed, front left of the desk. Coco is the larger one.
  const dogs = group(scene, [-1.05, 0, 0.6], 0.3, 'dogs');
  cyl(dogs, 0.38, 0.1, [0, 0.05, 0], 0xc8a682);
  box(dogs, [0.36, 0.16, 0.2], [-0.06, 0.18, -0.08], 0x8a4a2e);
  box(dogs, [0.12, 0.12, 0.12], [0.19, 0.21, -0.08], 0x7d7873);
  box(dogs, [0.25, 0.12, 0.15], [0.05, 0.16, 0.14], 0xeadbbd);
  box(dogs, [0.09, 0.09, 0.09], [0.225, 0.18, 0.14], 0xeadbbd);

  // Game day button on the wall, and the jacket it reveals.
  const gameday = group(scene, [0.9, 1.2, -0.44], 0, 'gameday');
  box(gameday, [0.16, 0.16, 0.02], [0, 0, 0.01], 0xe6e4df);
  const cap = cyl(gameday, 0.05, 0.03, [0, 0, 0.035], 0x8c8c8c);
  cap.rotation.x = Math.PI / 2;

  const jacket = group(scene, [-0.95, 1.15, -0.44], 0, 'jacket');
  box(jacket, [0.5, 0.55, 0.05], [0, 0, 0.035], 0x990000);
  box(jacket, [0.5, 0.03, 0.052], [0, 0.18, 0.035], 0xffcc00);
  jacket.visible = false;

  return { stack, cap, jacket };
}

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

  const { stack, cap, jacket } = buildRoom(scene);
  const camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 20);
  const offset = new THREE.Vector2();
  let dirty = true;

  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(HFOV / 2) / camera.aspect));
    camera.updateProjectionMatrix();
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
    setHover(pick());
  });
  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
    setHover(null);
  });

  // --- panels ----------------------------------------------------------
  function openPanel(id: string) {
    for (const panel of panels) panel.hidden = panel.dataset.panel !== id;
    panelEl.hidden = false;
    closeEl.focus({ preventScroll: true });
  }

  function closePanel() {
    panelEl.hidden = true;
  }

  closeEl.addEventListener('click', closePanel);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePanel();
  });

  let flipStart = 0;

  canvas.addEventListener('click', (event) => {
    trackPointer(event);
    const id = pick();
    if (!id) return closePanel();
    if (id === 'gameday') {
      gameDay = !gameDay;
      jacket.visible = gameDay;
      (cap.material as THREE.MeshLambertMaterial).color.set(gameDay ? 0x990000 : 0x8c8c8c);
      if (!gameDay && !panels.find((p) => p.dataset.panel === 'jacket')?.hidden) closePanel();
      if (hovered === 'gameday') labelEl.textContent = labelFor('gameday');
      dirty = true;
      return;
    }
    if (id === 'chips' && !reducedMotion.matches) flipStart = performance.now();
    openPanel(id);
  });

  // --- render loop -----------------------------------------------------
  // Only draws when something changed, so an idle desk costs nothing.
  renderer.setAnimationLoop((now) => {
    const follow = pointerInside && !reducedMotion.matches;
    const goalX = follow ? pointer.x * 0.14 : 0;
    const goalY = follow ? pointer.y * 0.07 : 0;
    if (Math.abs(goalX - offset.x) + Math.abs(goalY - offset.y) > 0.0005) {
      offset.x += (goalX - offset.x) * 0.06;
      offset.y += (goalY - offset.y) * 0.06;
      dirty = true;
    }

    if (flipStart) {
      const t = Math.min((now - flipStart) / 600, 1);
      stack.rotation.x = t * Math.PI * 2;
      stack.position.y = Math.sin(t * Math.PI) * 0.09;
      if (t === 1) flipStart = 0;
      dirty = true;
    }

    if (!dirty) return;
    dirty = false;
    camera.position.set(CAM_POS.x + offset.x, CAM_POS.y + offset.y, CAM_POS.z);
    camera.lookAt(CAM_TARGET);
    renderer.render(scene, camera);
  });
}
