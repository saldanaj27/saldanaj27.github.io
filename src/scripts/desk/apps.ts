// The little "apps" on the desk's screens: the project tree on the work
// laptop, and the windows on the monitor and the personal laptop (drag,
// close, dock, photos, mines). Plain DOM, no 3D.

/**
 * Work laptop: a project tree. Opening a folder shows its files and opens
 * its README in the editor. Nothing is open to begin with.
 */
function initTree(root: HTMLElement) {
  const dirs = [...root.querySelectorAll<HTMLButtonElement>('[data-dir]')];
  const readmes = [...root.querySelectorAll<HTMLButtonElement>('[data-open]')];
  const panes = [...root.querySelectorAll<HTMLElement>('[data-pane]')];
  const empty = root.querySelector<HTMLElement>('[data-editor-empty]');
  const tab = root.querySelector<HTMLElement>('[data-editor-tab]');
  const path = root.querySelector<HTMLElement>('[data-editor-path]');

  const open = (id: string) => {
    for (const pane of panes) pane.hidden = pane.dataset.pane !== id;
    for (const readme of readmes) {
      if (readme.dataset.open === id) readme.setAttribute('aria-current', 'true');
      else readme.removeAttribute('aria-current');
    }
    if (empty) empty.hidden = true;
    if (tab) tab.hidden = false;
    const name = dirs.find((dir) => dir.dataset.dir === id)?.dataset.name;
    if (path) path.textContent = `work  ›  ${name}  ›  README.md`;
  };

  for (const dir of dirs) {
    const children = root.querySelector<HTMLElement>(`[data-children="${dir.dataset.dir}"]`);
    dir.addEventListener('click', () => {
      const expand = dir.getAttribute('aria-expanded') !== 'true';
      dir.setAttribute('aria-expanded', String(expand));
      if (children) children.hidden = !expand;
      if (expand) open(dir.dataset.dir!);
    });
  }
  for (const readme of readmes) readme.addEventListener('click', () => open(readme.dataset.open!));
}

/**
 * Windows on the monitor and the personal laptop. Clicking one brings it to
 * the front, its title bar drags it, its red dot closes it, and a dock icon
 * brings it back. On small screens the windows are stacked in a column
 * (not `position: absolute`), and none of this applies.
 */
function initWindows(root: HTMLElement) {
  let top = 10;
  const raise = (win: HTMLElement) => (win.style.zIndex = String(++top));

  for (const win of root.querySelectorAll<HTMLElement>('[data-window]')) {
    win.addEventListener('pointerdown', () => raise(win));
    win.querySelector('[data-win-close]')?.addEventListener('click', () => (win.hidden = true));

    const bar = win.querySelector<HTMLElement>('.bar');
    if (!bar) continue;
    let grab: { x: number; y: number } | null = null;
    bar.addEventListener('pointerdown', (event) => {
      if ((event.target as HTMLElement).closest('button')) return;
      if (getComputedStyle(win).position !== 'absolute') return;
      grab = { x: event.clientX - win.offsetLeft, y: event.clientY - win.offsetTop };
      bar.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    bar.addEventListener('pointermove', (event) => {
      const area = win.offsetParent as HTMLElement | null;
      if (!grab || !area) return;
      // Keep the title bar reachable: below the menu bar, and never fully
      // off any edge.
      const menu = area.querySelector<HTMLElement>('.menubar')?.offsetHeight ?? 0;
      const keep = 60;
      const left = Math.min(Math.max(event.clientX - grab.x, keep - win.offsetWidth), area.clientWidth - keep);
      const y = Math.min(Math.max(event.clientY - grab.y, menu), area.clientHeight - bar.offsetHeight);
      win.style.left = `${left}px`;
      win.style.top = `${y}px`;
    });
    const drop = () => (grab = null);
    bar.addEventListener('pointerup', drop);
    bar.addEventListener('pointercancel', drop);
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-dock]')) {
    button.addEventListener('click', () => {
      const win = root.querySelector<HTMLElement>(`[data-window="${button.dataset.dock}"]`);
      if (!win) return;
      // The music window stays shut while there is nothing to show in it.
      const text = win.querySelector('[data-listening-text]');
      if (text && !text.textContent?.trim()) return;
      win.hidden = false;
      raise(win);
    });
  }
}

/**
 * Monitor: the reader pane docked on the right half shows About or
 * Projects. The tabs on the pane, the desktop icons and any in-text button
 * with a `data-view` switch it, so neither leaves the desk.
 */
function initReader(root: HTMLElement) {
  const panes = [...root.querySelectorAll<HTMLElement>('[data-view-pane]')];
  if (!panes.length) return;
  const triggers = [...root.querySelectorAll<HTMLElement>('[data-view]')];

  const show = (view: string) => {
    for (const pane of panes) {
      const on = pane.dataset.viewPane === view;
      if (on && pane.hidden) pane.scrollTop = 0;
      pane.hidden = !on;
    }
    for (const trigger of triggers) {
      const on = trigger.dataset.view === view;
      // Tabs say which is pressed, desktop icons which is current. In-text
      // buttons are plain links in effect and say neither.
      if (trigger.hasAttribute('aria-pressed')) trigger.setAttribute('aria-pressed', String(on));
      else if (trigger.matches('a') && on) trigger.setAttribute('aria-current', 'true');
      else trigger.removeAttribute('aria-current');
    }
  };

  for (const trigger of triggers) {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      show(trigger.dataset.view!);
    });
  }
  show('about');
}

/** The menu bar clocks show the visitor's own time. */
function initClock(root: HTMLElement) {
  const clocks = [...root.querySelectorAll<HTMLElement>('[data-clock]')];
  if (!clocks.length) return;
  const format = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const tick = () => clocks.forEach((clock) => (clock.textContent = format.format(new Date())));
  tick();
  setInterval(tick, 30_000);
}

function initPhotos(root: HTMLElement) {
  const photos = [...root.querySelectorAll<HTMLElement>('[data-photo]')];
  const count = root.querySelector<HTMLElement>('[data-photo-count]');
  if (!photos.length) return;
  let index = 0;
  const show = (next: number) => {
    index = (next + photos.length) % photos.length;
    photos.forEach((photo, i) => (photo.hidden = i !== index));
    if (count) count.textContent = `${index + 1} / ${photos.length}`;
  };
  root.querySelector('[data-photo-prev]')?.addEventListener('click', () => show(index - 1));
  root.querySelector('[data-photo-next]')?.addEventListener('click', () => show(index + 1));
  show(0);
}

/** A small mines game: clear every square that is not a mine. */
function initMines(root: HTMLElement) {
  const cells = [...root.querySelectorAll<HTMLButtonElement>('[data-cell]')];
  const status = root.querySelector<HTMLElement>('[data-mines-status]');
  const flagToggle = root.querySelector<HTMLButtonElement>('[data-mines-flag]');
  if (!cells.length || !status) return;
  const size = Math.sqrt(cells.length);
  const total = Number(root.querySelector<HTMLElement>('[data-mines]')?.dataset.mines ?? 10);

  let mines = new Set<number>();
  let open = new Set<number>();
  let flags = new Set<number>();
  let over = false;
  let flagMode = false;

  const neighbors = (i: number) => {
    const row = Math.floor(i / size);
    const col = i % size;
    const out: number[] = [];
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r >= 0 && r < size && c >= 0 && c < size && (r !== row || c !== col)) out.push(r * size + c);
      }
    }
    return out;
  };
  const nearby = (i: number) => neighbors(i).filter((n) => mines.has(n)).length;

  function draw() {
    cells.forEach((cell, i) => {
      const isOpen = open.has(i);
      const count = isOpen ? nearby(i) : 0;
      const mine = over && mines.has(i);
      cell.textContent = mine ? '✹' : isOpen ? (count ? String(count) : '') : flags.has(i) ? '⚑' : '';
      cell.dataset.state = mine ? 'mine' : isOpen ? 'open' : flags.has(i) ? 'flag' : 'closed';
      cell.dataset.count = String(count);
      const where = `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`;
      const what = mine ? 'mine' : isOpen ? (count ? `${count} nearby` : 'clear') : flags.has(i) ? 'flagged' : 'hidden';
      cell.setAttribute('aria-label', `${where}: ${what}`);
    });
    const won = !over && open.size === cells.length - total;
    status.textContent = over ? 'Boom. Try again.' : won ? 'Cleared.' : `${total - flags.size} mines left`;
    if (won) over = true;
  }

  function reveal(start: number) {
    // The first click is always safe: mines are laid after it, away from it.
    if (!mines.size) {
      const safe = new Set([start, ...neighbors(start)]);
      while (mines.size < total) {
        const at = Math.floor(Math.random() * cells.length);
        if (!safe.has(at)) mines.add(at);
      }
    }
    if (mines.has(start)) {
      over = true;
      return;
    }
    const queue = [start];
    while (queue.length) {
      const i = queue.pop()!;
      if (open.has(i) || flags.has(i)) continue;
      open.add(i);
      if (nearby(i) === 0) queue.push(...neighbors(i));
    }
  }

  function toggleFlag(i: number) {
    if (open.has(i)) return;
    if (flags.has(i)) flags.delete(i);
    else flags.add(i);
  }

  cells.forEach((cell, i) => {
    cell.addEventListener('click', () => {
      if (over) return;
      if (flagMode) toggleFlag(i);
      else if (!flags.has(i)) reveal(i);
      draw();
    });
    cell.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      if (over) return;
      toggleFlag(i);
      draw();
    });
  });
  flagToggle?.addEventListener('click', () => {
    flagMode = !flagMode;
    flagToggle.setAttribute('aria-pressed', String(flagMode));
  });
  root.querySelector('[data-mines-reset]')?.addEventListener('click', () => {
    mines = new Set();
    open = new Set();
    flags = new Set();
    over = false;
    draw();
  });
  draw();
}

export function initApps(root: HTMLElement) {
  initTree(root);
  initReader(root);
  initWindows(root);
  initClock(root);
  initPhotos(root);
  initMines(root);
}
