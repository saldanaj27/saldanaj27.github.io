// The little "apps" on the desk's screens: project tabs on the work laptop,
// and the windows on the personal laptop (photos, mines). Plain DOM, no 3D.

/** Work laptop: the sidebar picks which project is open. */
function initTabs(root: HTMLElement) {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  const panes = [...root.querySelectorAll<HTMLElement>('[data-pane]')];
  const select = (id: string) => {
    for (const tab of tabs) tab.setAttribute('aria-selected', String(tab.dataset.tab === id));
    for (const pane of panes) pane.hidden = pane.dataset.pane !== id;
  };
  for (const tab of tabs) tab.addEventListener('click', () => select(tab.dataset.tab!));
}

/** Personal laptop: clicking a window brings it to the front. */
function initWindows(root: HTMLElement) {
  let top = 10;
  for (const win of root.querySelectorAll<HTMLElement>('[data-window]')) {
    win.addEventListener('pointerdown', () => (win.style.zIndex = String(++top)));
  }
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
  initTabs(root);
  initWindows(root);
  initPhotos(root);
  initMines(root);
}
