// The little "apps" on the desk's screens: the project tree on the work
// laptop, and the windows on the monitor and the personal laptop (drag,
// close, dock, photos, mines). Plain DOM, no 3D.

/**
 * Work laptop: a project tree. Opening a folder shows its files and opens
 * its README in the editor. It starts on the Kubernetes operator's README.
 */
function initTree(root: HTMLElement) {
  const dirs = [...root.querySelectorAll<HTMLButtonElement>('[data-dir]')];
  const readmes = [...root.querySelectorAll<HTMLButtonElement>('[data-open]')];
  const panes = [...root.querySelectorAll<HTMLElement>('[data-pane]')];
  const empty = root.querySelector<HTMLElement>('[data-editor-empty]');
  const tab = root.querySelector<HTMLElement>('[data-editor-tab]');
  const path = root.querySelector<HTMLElement>('[data-editor-path]');

  // Group folders only show and hide what is inside them.
  for (const group of root.querySelectorAll<HTMLButtonElement>('[data-group]')) {
    group.addEventListener('click', () => {
      const expand = group.getAttribute('aria-expanded') !== 'true';
      group.setAttribute('aria-expanded', String(expand));
      (group.nextElementSibling as HTMLElement).hidden = !expand;
    });
  }

  const open = (id: string) => {
    for (const pane of panes) pane.hidden = pane.dataset.pane !== id;
    for (const readme of readmes) {
      if (readme.dataset.open === id) readme.setAttribute('aria-current', 'true');
      else readme.removeAttribute('aria-current');
    }
    if (empty) empty.hidden = true;
    if (tab) tab.hidden = false;
    // Small screens show only the project folders, so mark the open one.
    for (const dir of dirs) dir.toggleAttribute('data-current', dir.dataset.dir === id);
    const name = dirs.find((dir) => dir.dataset.dir === id)?.dataset.name;
    if (path) path.textContent = `work  ›  ${name?.replace('/', '  ›  ')}  ›  README.md`;
  };

  for (const dir of dirs) {
    const children = root.querySelector<HTMLElement>(`[data-children="${dir.dataset.dir}"]`);
    dir.addEventListener('click', () => {
      // Where the folder arrows are hidden (small screens), a folder is just
      // a button for its project: it always opens, never collapses.
      const chevron = dir.querySelector('.chev')!;
      const expand = getComputedStyle(chevron).display === 'none' || dir.getAttribute('aria-expanded') !== 'true';
      dir.setAttribute('aria-expanded', String(expand));
      if (children) children.hidden = !expand;
      if (expand) open(dir.dataset.dir!);
    });
  }
  for (const readme of readmes) readme.addEventListener('click', () => open(readme.dataset.open!));

  // Visitors in a hurry land on the lead project without a click.
  dirs.find((dir) => dir.dataset.dir === 'rbac')?.click();

  // The tab's ×: back to the empty editor and its shortcut hints.
  root.querySelector('[data-editor-close]')?.addEventListener('click', () => {
    for (const pane of panes) pane.hidden = true;
    for (const readme of readmes) readme.removeAttribute('aria-current');
    for (const dir of dirs) dir.removeAttribute('data-current');
    if (empty) empty.hidden = false;
    if (tab) tab.hidden = true;
    if (path) path.textContent = 'work';
  });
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
      // Kept as fractions too, so the laptop's small drawing can follow.
      win.dataset.rx = String(left / area.clientWidth);
      win.dataset.ry = String(y / area.clientHeight);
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
 * Monitor: the reader pane shows About. Its desktop icon (`data-view`)
 * brings it forward; Projects goes to the work laptop (see index.ts).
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
      // Desktop icons say which is current. In-text buttons are plain links
      // in effect and say nothing.
      if (trigger.matches('a') && on) trigger.setAttribute('aria-current', 'true');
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

/**
 * Work laptop: a small pretend shell in the IDE's terminal tool window. It
 * knows the project folders in the tree (and opens their READMEs), a few
 * facts, the site's theme and game day, and some jokes. Nothing here runs
 * anything real.
 */
function initTerminal(root: HTMLElement) {
  const term = root.querySelector<HTMLElement>('[data-term]');
  const log = root.querySelector<HTMLElement>('[data-term-log]');
  const form = root.querySelector<HTMLFormElement>('[data-term-form]');
  const input = root.querySelector<HTMLInputElement>('[data-term-input]');
  const promptEl = root.querySelector<HTMLElement>('[data-term-prompt]');
  const toggles = [...root.querySelectorAll<HTMLButtonElement>('[data-term-toggle]')];
  if (!term || !log || !form || !input || !promptEl) return;

  const RESUME = '/Javier_Saldana_Resume.pdf';
  const EMAIL = 'saldanaj27@gmail.com';
  const dirs = [...root.querySelectorAll<HTMLButtonElement>('[data-dir]')];
  const projects = new Map(dirs.map((dir) => [dir.dataset.name!, dir.dataset.dir!]));
  const groups = [...new Set([...projects.keys()].map((n) => n.split('/')[0]))];
  /** What a folder that is not a project holds: the groups, or one group's projects. */
  const inside = (at: string) =>
    at ? [...projects.keys()].filter((n) => n.startsWith(`${at}/`)).map((n) => n.slice(at.length + 1)) : groups;
  let cwd = '';
  let greeted = false;
  const history: string[] = [];
  let back = 0;

  const line = (text: string, kind = 'out') => {
    const p = document.createElement('p');
    p.className = kind;
    p.textContent = text;
    log.append(p);
    return p;
  };
  const link = (label: string, href: string, before = '') => {
    const p = line(before);
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (href.startsWith('http')) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    p.append(a);
  };
  const where = () => (cwd ? `~/work/${cwd}` : '~/work');
  const drawPrompt = () => {
    promptEl.innerHTML = '';
    promptEl.append('javier@desk ');
    const b = document.createElement('b');
    b.textContent = where();
    promptEl.append(b, ' %');
  };

  /** Opens a project's README in the editor, expanding its folder. */
  const openProject = (name: string) => {
    const id = projects.get(name);
    if (!id) return false;
    const dir = dirs.find((d) => d.dataset.dir === id)!;
    const group = root.querySelector<HTMLButtonElement>(`[data-group="${name.split('/')[0]}"]`);
    if (group?.getAttribute('aria-expanded') === 'false') group.click();
    if (dir.getAttribute('aria-expanded') !== 'true') dir.click();
    else root.querySelector<HTMLButtonElement>(`[data-open="${id}"]`)?.click();
    return true;
  };
  /** The first paragraph of a project's README, as a one-line summary. */
  const summary = (name: string) =>
    root.querySelector(`[data-pane="${projects.get(name)}"] p`)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  /** A path argument as a folder, relative to the current one, and what is left over. */
  const resolve = (arg = '') => {
    const parts = arg.replace(/^~\/work\/?/, '').split('/').filter((x) => x && x !== '.');
    let at = arg.startsWith('~') ? '' : cwd;
    for (const part of parts) {
      const next = at ? `${at}/${part}` : part;
      // A project's own name works from anywhere above it, as a shortcut.
      const short = [...projects.keys()].find((n) => n.endsWith(`/${part}`) && n.startsWith(at));
      if (part === '..') at = at.split('/').slice(0, -1).join('/');
      else if (projects.has(next) || groups.includes(next)) at = next;
      else if (short && !projects.has(at)) at = short;
      else return { at, file: part };
    }
    return { at, file: '' };
  };

  const listing = (all: boolean) => {
    if (projects.has(cwd)) {
      const id = projects.get(cwd);
      const files = [...root.querySelectorAll(`[data-children="${id}"] > li`)].map((li) => {
        const name = li.textContent!.trim().replace(/^›\s*/, '').replace(/^M↓/, '');
        return li.matches('.row') && li.querySelector('svg') ? `${name}/` : name;
      });
      return files.join('   ');
    }
    return [...(all && !cwd ? ['.idea/', '.gitignore', '.coffee'] : []), ...inside(cwd).map((n) => `${n}/`)].join('   ');
  };

  const commands: Record<string, (args: string[]) => void> = {
    help: () => {
      for (const row of [
        'whoami            who is this',
        'ls, cd, cat       look around the projects',
        'open <project>    open a README in the editor',
        'resume            my resume (PDF)',
        'contact           email, LinkedIn, GitHub',
        'neofetch          the usual',
        'theme             lights on or off',
        'gameday           toggle game day',
        'clear, history, exit',
      ])
        line(row);
      line('Some commands are not on this list.', 'out dim');
    },
    whoami: () => {
      line('Javier Saldana');
      line('Lead software engineer. New York, from LA.');
    },
    pwd: () => line(`/Users/javier/${where().slice(2)}`),
    ls: (args) => {
      const all = args.some((a) => a.startsWith('-') && a.includes('a'));
      const target = args.find((a) => !a.startsWith('-'));
      if (target) {
        const { at, file } = resolve(target);
        if (file) return void line(`ls: ${target}: No such file or directory`, 'err');
        const was = cwd;
        cwd = at;
        line(listing(all));
        cwd = was;
        return;
      }
      line(listing(all));
    },
    cd: (args) => {
      const target = args[0] ?? '~';
      if (target === '~' || target === '~/work') return void (cwd = '');
      const { at, file } = resolve(target);
      if (file) return void line(`cd: no such file or directory: ${target}`, 'err');
      cwd = at;
    },
    cat: (args) => {
      if (!args.length) return void line('cat: give it a file. Try: cat FICO/rambi/README.md', 'err');
      for (const arg of args) {
        const { at, file } = resolve(arg);
        if (!at && file === '.coffee') line('Dark roast. Mug number three. There is a crack in it.');
        else if (!at && file === '.gitignore') line('node_modules/\n.env\nmy-sleep-schedule');
        else if (projects.has(at) && file.toLowerCase() === 'readme.md') {
          line(summary(at));
          openProject(at);
          line(`(opened ${at}/README.md in the editor)`, 'out dim');
        } else if (at && !file) line(`cat: ${arg}: Is a directory`, 'err');
        else line(`cat: ${arg}: set dressing, only the READMEs are real`, 'err');
      }
    },
    open: (args) => {
      const name = resolve(args[0] ?? cwd).at;
      if (!openProject(name)) return void line(`open: which one? ${[...projects.keys()].join(', ')}`, 'err');
      line(`Opened ${name}/README.md`);
    },
    resume: () => {
      link('Javier_Saldana_Resume.pdf', RESUME, 'Opening ');
      window.open(RESUME, '_blank', 'noopener');
    },
    contact: () => {
      link(EMAIL, `mailto:${EMAIL}`, 'email     ');
      link('linkedin.com/in/javier-saldana27', 'https://linkedin.com/in/javier-saldana27', 'linkedin  ');
      link('github.com/saldanaj27', 'https://github.com/saldanaj27', 'github    ');
    },
    neofetch: () => {
      const art = ['  ________  ', ' |  ____  | ', ' | |    | | ', ' | |____| | ', ' |________| ', '    _||_    ', '  /______\\  '];
      const info = [
        'javier@desk',
        '-----------',
        'OS      deskOS (three.js)',
        'Host    New York, NY',
        'Origin  Los Angeles',
        'Role    Lead software engineer',
        'Focus   platform, identity, access',
        'Dogs    Rambi, Coco',
        'Uptime  since the first coffee',
      ];
      for (let i = 0; i < info.length; i++) line(`${art[i] ?? ' '.repeat(12)}  ${info[i]}`);
    },
    theme: () => {
      document.getElementById('theme-toggle')?.click();
      line('Flipped the light switch.');
    },
    gameday: () => root.dispatchEvent(new CustomEvent('desk:gameday')),
    date: () => line(new Date().toString()),
    echo: (args) => line(args.join(' ')),
    history: () => history.forEach((h, i) => line(`${String(i + 1).padStart(4)}  ${h}`)),
    clear: () => log.replaceChildren(),
    exit: () => setOpen(false),

    // Not on the help list.
    sudo: () => line('javier is not in the sudoers file. This incident will be reported to Rambi.', 'err'),
    rm: (args) =>
      args.some((a) => a.startsWith('-') && a.includes('r'))
        ? line('Nope. This desk took a while to build.', 'err')
        : line('rm: nothing here is yours to delete', 'err'),
    pet: (args) => {
      const dog = (args[0] ?? '').toLowerCase();
      if (dog === 'rambi') line('Rambi thumps a tail without waking up.');
      else if (dog === 'coco') line('Coco sighs and stretches. Keep going.');
      else line('pet: who? Rambi or Coco', 'err');
    },
    coffee: () => line('Refilled. That is mug number three.'),
    mines: () => line('Best time on 16×30: 69.12 seconds. There is a board on the personal laptop.'),
    git: (args) => {
      if (args[0] === 'status') line('On branch main\nnothing to commit, working tree clean (for once)');
      else if (args[0] === 'log')
        line('a1b2c3d  add coffee\n9f8e7d6  remove coffee from keyboard\n4c5d6e7  fix: off by one (again)\n0d1e2f3  initial commit');
      else if (args[0] === 'blame') line('It was me.');
      else line(`git: '${args[0] ?? ''}' is a real command, just not here. Try status, log or blame.`, 'err');
    },
    vim: () => line('You are now trapped in vim. Just kidding. Type :q to feel free anyway.'),
    ':q': () => line('Free.'),
    hire: () => {
      line('Great idea.');
      link(EMAIL, `mailto:${EMAIL}`, 'Say hello: ');
    },
    ping: () => line('pong'),
    make: (args) => line(args[0] === 'coffee' ? 'make: coffee is up to date.' : 'make: *** No rule to make target. Stop.', args[0] === 'coffee' ? 'out' : 'err'),
    whereis: () => line('New York. Los Angeles at heart.'),
    ssh: () => line('ssh: connect to host: permission denied (nice try)', 'err'),
  };
  commands.ll = (args) => commands.ls(['-la', ...args]);
  commands.dir = commands.ls;
  commands.fastfetch = commands.neofetch;
  commands.email = commands.contact;
  commands.cls = commands.clear;
  commands.vi = commands.vim;
  commands.nvim = commands.vim;
  commands.quit = commands.exit;

  root.addEventListener('desk:gameday-changed', (event) => {
    line((event as CustomEvent<boolean>).detail ? 'Game day. Fight on.' : 'Back to work.', 'ok');
  });

  const run = (raw: string) => {
    const text = raw.trim();
    const echo = line('', 'cmd');
    echo.append(promptEl.textContent ?? '', ' ', text);
    if (!text) return;
    history.push(text);
    const [name, ...args] = text.split(/\s+/);
    const command = commands[name.toLowerCase()];
    if (command) command(args);
    else line(`zsh: command not found: ${name}. Try 'help'.`, 'err');
  };

  function setOpen(open: boolean) {
    term!.hidden = !open;
    for (const t of toggles) t.setAttribute('aria-expanded', String(open));
    if (!open) return;
    if (!greeted) {
      greeted = true;
      line(`Last login: ${new Date().toDateString()} on ttys001`, 'out dim');
      line("Type 'help' to see what's here.");
    }
    drawPrompt();
    input!.focus({ preventScroll: true });
  }

  for (const t of toggles) t.addEventListener('click', () => setOpen(term.hidden));
  root.querySelector('[data-term-close]')?.addEventListener('click', () => setOpen(false));
  log.addEventListener('click', () => {
    if (!getSelection()?.toString()) input.focus({ preventScroll: true });
  });
  // ⌥F12, as in the real IDE, while the work laptop is open.
  document.addEventListener('keydown', (event) => {
    const work = root.querySelector<HTMLElement>('[data-panel="work"]');
    if (event.altKey && event.key === 'F12' && work && !work.hidden && !work.closest('[hidden]')) {
      event.preventDefault();
      setOpen(term.hidden);
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run(input.value);
    input.value = '';
    back = 0;
    drawPrompt();
    log.scrollTop = log.scrollHeight;
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      back = Math.min(Math.max(back + (event.key === 'ArrowUp' ? 1 : -1), 0), history.length);
      input.value = back ? history[history.length - back] : '';
    } else if (event.key === 'Tab') {
      // Complete a command name, or a project folder after it.
      event.preventDefault();
      const parts = input.value.split(' ');
      const word = parts[parts.length - 1];
      const pool = parts.length === 1 ? Object.keys(commands).filter((c) => /^[a-z]/.test(c)) : projects.has(cwd) ? ['README.md'] : inside(cwd).map((n) => `${n}/`);
      const hits = pool.filter((c) => c.startsWith(word));
      if (hits.length === 1) {
        parts[parts.length - 1] = hits[0];
        input.value = parts.join(' ') + (parts.length === 1 ? ' ' : '');
      } else if (hits.length > 1) {
        line(hits.join('   '));
        log.scrollTop = log.scrollHeight;
      }
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      log.replaceChildren();
    }
  });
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
  initTerminal(root);
  initReader(root);
  initWindows(root);
  initClock(root);
  initPhotos(root);
  initMines(root);
}
