# Desk homepage: handoff plan

The homepage becomes a 3D replica of Javier's desk. Objects are clickable and
lead to the existing pages. Status: tasks 1 to 7 are built on `desk-3d`.
What is left is under "Blocked on Javier", then his review and the merge.

Code: `src/components/Desk.astro` (markup, copy, styles),
`src/scripts/desk/scene.ts` (models), `art.ts` (drawn textures: screens,
cities, jersey, jacket), `index.ts` (camera, input, animations), `apps.ts`
(tabs, photo viewer, mines), `src/data/gamedays.ts`, `worker/spotify/`.

## Decisions

- Some form of 3D. The exact style is open to experiment.
- The desk is the whole homepage. When WebGL is available the header, footer
  and plain homepage are hidden, and the monitor's desktop icons carry the
  links (resume, projects, about, LinkedIn, GitHub, email). The other pages
  keep their header.
- The room does not have to match the real one. Go with what looks best.
- Work on a branch (`desk-3d`). Commit and push each change quickly. Do not
  merge to `main` (which deploys) until Javier approves.

## Rules

- Public repo. Reference photos live in `design/reference/` (gitignored).
  Never commit them or publish them.
- `npm run build` must pass, including `scripts/scrub-check.sh`.
- The scrub check cannot read images. Rambi screenshots must use made-up demo
  data, with no ticket text, repo names or coworkers, and Javier must confirm
  they are allowed to be posted.
- Copy: first person, no em-dashes, honest about scope. No mention of patents.
- Content is hand-written. On 2026-12-07 Javier asked for the desk's copy to be drafted from his career directory (see "Next sessions", stream B). That is a one-time, by-hand pull that still goes through the scrub rules. No automatic sync.
- No USC logos. Jacket and dog jerseys use plain cardinal and gold.

## Objects

| Object | Position | Click result |
|---|---|---|
| Work laptop | Left | Zooms in. A dark IDE: project folders in a tree. Opening a folder opens its README (description and metrics). Starts with the Kubernetes operator's README open |
| Monitor | Center | Zooms in. A desktop with a menu bar and wallpaper: link icons on the left, a scrollable, draggable "about" window |
| Personal laptop | Right, toward the back | Zooms in. A desktop with a dock and draggable windows: about, photos, music, a mines game |
| Controller | Beside monitor | Rumbles, note |
| Poker chips | On the mouse pad | One stack is cut in two and shuffled back together, note |
| Coffee and banana | In front of monitor | Mug lifts for a sip, banana rocks, note |
| Game day button | Wall, right of the monitor | Toggles the USC theme |
| USC jacket (game day only) | Hung on the wall, right | Note |
| Window | Wall, left of the desk | Shows New York. Click and the blind drops, then lifts on Los Angeles (and back) |
| Light switch | Low on the wall, right of the desk | Toggles the site's light and dark theme |
| Rambi and Coco on their bed | Floor, close beside the desk on the left | Note |

Notes are small bubbles above the object. They fade after about four seconds,
or when the pointer leaves the object and comes back.

## Layout from the photos

Reference: `design/reference/converted/`. `IMG_1003.jpg` is the front view and
the suggested default camera. `IMG_1001.jpg` and `IMG_1002.jpg` are from above.

- White standing desk against a plain gray-green wall, dark carpet.
- Left: gray laptop raised on a silver stand, angled inward.
- Center: black monitor split into two windows. Mug and banana in front.
- Right of monitor: black controller, colorful pen cup behind it.
- Far right: smaller dark laptop, flat on the desk, angled inward.
- Front: white compact keyboard. White mouse on a black oval pad, blue and
  white poker chips on the pad.
- Details: pack of gum. The nightstand and the game console under the desk
  are left out of the scene on purpose.
- Room colors stay light in both site themes.
- Dog bed: round, shaggy tan. Coco is larger, reddish brown with gray ears.
  Rambi is smaller, cream and curly.

Do not copy what is on the real screens, or any brand logos or artwork (mug,
pen cup, gum, mouse pad). Draw our own screen content.

## Game day theme

- A button switches the room: jacket hung on the wall, dogs in their jerseys,
  cardinal and gold accents. A second click switches back.
- On USC football game days it turns on automatically. Keep the game dates in a
  data file and compare against today in `America/Los_Angeles`.
- A visitor's own button choice wins over the automatic setting.
- Built. Dates live in `src/data/gamedays.ts`. Only one confirmed date is in
  there (2027-09-04, UNLV); add the rest when the schedule is announced.
- The visitor's choice is kept in `sessionStorage`, so it lasts one visit.
- Dog jerseys: cardinal mesh, gold stitching, gold "TROJANS" arched over "80"
  on the back. Same on both dogs.
- Jacket: cardinal pullover windbreaker, gold piping along the collar,
  shoulders and sleeves, "TROJANS" in small gold letters on one sleeve.
- Leave off the interlocking SC mark and the sportswear brand logo.

## Spotify

- Personal laptop shows the current track, else the last played, else top
  artists, else nothing.
- Live data needs a small server function (for example a Cloudflare Worker) to
  hold the secrets. Never put them in the browser. Javier approved a
  Cloudflare Worker.
- `scripts/spotify-auth.mjs` already requests the scopes needed.
- The worker is written (`worker/spotify/`, setup steps in its
  `wrangler.toml`) but not deployed. The site reads its URL from
  `PUBLIC_SPOTIFY_ENDPOINT` at build time. Without it the laptop falls back
  to the top artists in `src/data/spotify.json`, then to nothing.
- The existing refresh is not working: `SPOTIFY_REFRESH_TOKEN` is not set and
  GitHub disabled the scheduled workflow for inactivity.

## Tasks

1. **Greybox.** Done.
2. **Camera and panels.** Done. Screens zoom in and show their panel on the
   display. Escape, the back button, or a click outside returns.
3. **Models.** Done, all built from three.js primitives in `scene.ts`, so
   there is nothing downloaded to license or credit. The dogs breathe. Screen
   drawings and the hover glow use the tokens in `src/styles/global.css`.
4. **Content.** The draft copy below is wired in. Not yet approved.
5. **Fallbacks.** Done. Without WebGL or JavaScript the desk is removed and
   the plain homepage shows. On phones the scene is square, screen panels
   fill the stage, and every object is also a button under the scene.
6. **Accessibility.** Done. Every object is a labeled button (hidden from
   sight on large screens, focusing one highlights its object).
   `prefers-reduced-motion` stops the camera drift, breathing, shuffle and
   blind. In the dark theme the room lights go off and night falls outside.
7. **Performance.** Text and nav render first and three.js loads on demand
   (about 560 KB of script, 143 KB gzipped, no 3D asset files). Rendering stops when nothing
   moves or the desk is off screen.
8. **Review and ship.** Checked in headless Chrome at desktop and phone
   sizes. Still to do: a real phone, then Javier approves the merge.

## Blocked on Javier

- A Cloudflare account and the Spotify refresh token.
- Rambi screenshots (see rules).
- Which photos belong in the personal laptop's Photos window. It uses the
  five already on the About page.
- Approval of the draft copy below.
- USC game dates for `src/data/gamedays.ts`.
- Work page rewrite. Those pages are unlinked and `noindex` until reviewed, so
  the work laptop must not link to them on the live site before then.

## Draft copy (not yet approved)

**Hint on load:** This is my desk. Click around.

**Monitor:** I build identity and authorization infrastructure, and the AI
agent tooling my team ships with.
Tiles: 1M+ daily auth requests · 100+ services consuming · 2h → 8m RBAC
provisioning · 62% cheaper Rambi planning

**Work laptop**

- **Rambi.** An agent harness I built that takes a ticket from plan to
  reviewed pull request, with human approval along the way.
- **Kubernetes RBAC operator.** I designed and built it so teams declare
  permissions in YAML. Provisioning went from 2 hours to about 8 minutes.
- **Authorization platform.** A team system that lets services make
  authorization decisions locally. I built the shared Java client library and
  contributed to the bundle pipeline.

**Personal laptop:** I'm Peruvian-American, from Los Angeles, and moved to New
York for college. Outside work you'll find me playing Minesweeper or soccer, or
trying to run more consistently.

**Controller:** In rotation: Apex Legends, EA Sports College Football 26,
Minesweeper, Sudoku, and the occasional Minecraft.

**Poker chips:** What my hands do while my head is working on something.

**Coffee and banana:** Breakfast. Every day.

**USC jacket:** I didn't go to USC. I grew up in LA cheering for them, which
is explanation enough.

**Game day button:** Game day / Back to work

**Spotify:** Listening now / Last played

**Dogs:** Rambi (cream) and Coco (brown), both past sixteen. Yes, I named an
agent harness after Rambi.

## Ideas not built yet

- **First person mode.** Javier walks in, sits down, and the view becomes his
  point of view at the desk: sip the coffee, eat the banana, move the mouse
  to open a screen, pet the dogs. Possibly starting from a bed, asleep with a
  book over his face, and the visitor wakes him. He is seen from behind:
  white hoodie, hat. Keep the current wide view as the default so the
  trinkets stay visible, and make any intro skippable.

## Decisions since the first build

- Javier asked for the official GitHub and LinkedIn icons on the monitor
  (`src/data/brand-icons.ts`). They link to his own profiles. Every other
  icon, wallpaper and window is still our own drawing, and the "no brand
  logos" rule still holds for the objects in the room.
- The file names in the work laptop's project tree, other than README.md,
  are set dressing. Javier should swap in names he is happy to show.
- Open: whether "authorization platform" stays as a third project folder.
- Open: better models for the dogs, the bed and the jacket, and the two city
  pictures. Likely real 3D models (.glb) and illustrated images in place of
  the shapes and drawings made in code.

## Next sessions (handoff, 2026-12-07)

State: everything above is built and committed on `desk-3d` through
`36adf79`. The branch has never been pushed (the push was blocked in the
session that built it; Javier runs `git push -u origin desk-3d` himself).
Nothing is merged to `main`. Javier wants the rest done in later sessions,
by several agents. The streams below touch different files so they can run
in parallel; each should work in its own worktree and commit small.

How to test: `npm run build` (includes the scrub check), `npx tsc --noEmit
-p .`, then `npx astro preview` and look at it in a browser at desktop and
phone widths, in both themes, with game day on and off.

### A. Screens: layout (Desk.astro, apps.ts, index.ts, art.ts painters)

1. Move "Back to desk" out of the screens. One clear button at the top
   right of the page itself, the same for all three screens. Keep Escape.
2. Monitor: the about window becomes the right half of the screen, fixed
   (not draggable, no traffic-light behavior), and holds the full "about me".
   Smaller type, laid out so it mostly fits without scrolling. Smaller
   desktop icons so the page gets more room.
3. Monitor: nothing on it should leave the desk. Projects and About open
   inside the screen (as windows or views), not as separate pages. That
   means redesigning the content of `/about/` and `/projects/` for the
   screen. Resume PDF, LinkedIn, GitHub and Email may still open outside.
   Keep the standalone pages for the no-WebGL fallback and for search.
4. Personal laptop: keep the draggable windows and dock (Javier likes
   them). Redesign `me.txt` to be more fun and more designed.
5. Work laptop: keep the IDE. Javier offered real screenshots of his
   IntelliJ dark layout for reference; ask for them (no real code or repo
   names in them). Decide with him whether `authorization-platform` stays
   as a folder, since it is the umbrella for the other work.
6. Update the small screen drawings in `art.ts` to match whatever changes.

Status (2026-12-07, branch `desk-screens-layout`): 1, 2, 3, 4 and 6 done.
The monitor's right half is a fixed reader with two views, `about.txt` and
`projects`, switched by its tabs or the desktop icons. Its copy is the
published About and Projects pages, condensed; stream B may rewrite it.
`me.txt` is a character sheet on a legal pad, every fact from the About
page. Mines moved to the right so it no longer covers `me.txt`.

Second pass, after Javier's feedback: 5 done. The IDE follows his IntelliJ
screenshot (islands layout, tool strips, breadcrumb status bar, shortcut
hints when nothing is open). `authorization-platform` dropped; he may add
another project later. The READMEs are full write-ups condensed from the
unreviewed work pages, so they wait on the same review. Monitor: icons in
one column against the left edge, the reader has an app bar with an
About/Projects switch, its type stops at 13px and it widens on narrow
screens instead. Title is now "Software Engineer (Platform, Identity and
Access Management)", here and on the fallback homepage. "Back to desk" is
faint and see-through.

Terminal easter egg (built 2026-12-07, Javier's pick from IDEAS.md): the
IDE's terminal icon, or ⌥F12, opens a pretend shell docked under the tree
and editor. Commands are in `initTerminal` in `apps.ts`: help, whoami, ls,
cd, cat (opens READMEs in the editor), open, resume, contact, neofetch,
theme, gameday, plus unlisted jokes (sudo, rm -rf, pet rambi, git log,
vim, hire, make coffee). Game day goes through a `desk:gameday` event so
the screen stays open. On phones an "Open terminal" button shows instead.

### B. Screens: copy (Desk.astro text only)

Javier asked for the copy to be filled out from his career directory
(`~/Documents/career/`), including his interview question bank there, which
he says is how he actually talks. Use it for voice and for facts. Targets:
`about.txt` on the monitor, `me.txt` on the personal laptop, and the three
READMEs in the IDE. Audience: recruiters, and anyone curious about him. It
can be more playful than the rest of the site.

Limits that still apply, all of them:
- The career notes are internal. Everything goes through the scrub rules
  (`scripts/scrub-check.sh`, and the plan it came from). No internal
  service, vendor or colleague names. No UID generation service. No patent.
- First person, no em-dashes, honest about what was his and what was the
  team's, trade-offs stated.
- Write it by hand, once. Do not build anything that reads the directory.
- Show Javier the draft before it counts as approved. The employer policy
  review is still open (see "Blocked on Javier").

### C. Art direction and models (scene.ts, art.ts)

Javier does not want realism. He wants it to look like a game, "very
noticeably pixelated", with more detail on every object. Our reading: low
poly shapes with small, hand-drawn pixel textures shown unsmoothed
(`NearestFilter`), in the spirit of early 3D console games, or full voxel
models. Confirm which with him using one object done both ways before
converting the room.

Decided 2026-12-07: style A, low poly with pixel textures (`NearestFilter`)
and the frame drawn at low resolution, scaled up with hard pixels. The
comparison, with the voxel sample kept for later, is in
`design/style-samples/`.

Style A, first pass (2026-12-07): the frame is drawn at a third of the page's
resolution (`PIXEL_SIZE` in index.ts). Pixel textures (painters at the end of
art.ts) on the mug (stripe, crack, drips, puddle), banana, desk top, the
laptops' keyboards (real row layout, 3x5 legends) and the dogs. Laptops have
black bezels and darker trays. Dogs rebuilt from the bed photo
(`public/photos/family-5.jpg`): each body is one tapered tube along a curve,
Coco in a C along the front with a red collar, Rambi inside it, heads
together. Game day jersey is a sleeve over the middle of each body with
"80" on both sides; "TROJANS" was dropped for now. Still to convert:
jacket, cities, controller, chips, pen cup, keyboard, mouse, window.
Better dogs would come from a model made offline: see
`design/OFFLINE-MODELS.md`.

After Javier's first look (2026-12-07): pixels were too large and things
were hard to read, so `PIXEL_SIZE` went from 3 to 2 (1.5 on phones). The
city views are drawn large, then shrunk with `shrinkKeepingLights` so lit
windows and stars stay as single bright pixels. Chips are larger with edge
spots. The zoom is 700 ms.

Then (same day): `PIXEL_SIZE` 1.5 (1.25 on phones). Everything else in
style A: jacket (drawn large and shrunk, keeping the gold), controller top,
pen cup, gum, desk keyboard (same layout as the laptops'), mouse pad and
mouse, window frame and blind, carpet. Camera target raised to 0.76 to
make room on the wall.

Room additions built (Javier approved the ideas): a shelf between the
window and the monitor (books, plant, soccer ball, Peru flag), a framed LA
to NYC map, a photo strip right of the monitor that opens the Photos window
(it uses the published photos), a dark navy rug, and a
desk lamp on the back right corner that comes on in the dark theme and
toggles on click. The game day button moved right to make room. New notes
(ball, flag, map) are draft copy, not yet approved.

Screens: the small drawings on the displays now read the real panels
(`setScreenSource` in art.ts), so they show the same layout and text, and
each display is redrawn when its screen closes: the reader's view, the
open README, the terminal, open and dragged windows, the current photo
and the Mines board. The monitor's drawing puts the reader where it
really starts: half the screen on wide windows, nearly all of it on narrow
ones (measured on close, estimated before the first open).

Wanted details:
- Coffee mug: cracks, and coffee spilled or dripping.
- Laptops: more color and contrast between screen bezel, lid and body.
- Laptop keyboards: laid out like a real MacBook keyboard. Key rows of
  different widths (tab, caps, shift, return, the space bar and modifier
  row, arrow cluster), with legends drawn on a texture. Function row,
  trackpad. No Apple logo.
- Dogs, bed and jacket: Javier is still not happy with these. Rebuild them
  in the chosen style rather than chasing realism. He has offered to supply
  material (photos, or models) if told what is needed.
- City pictures: redo as pixel art in the same style. Window design is
  undecided; he said it can wait.

Ideas for the room, offered to Javier, none approved yet:
- Shelf above the desk: books, a plant, a soccer ball, a small Peru flag or
  alpaca figure.
- Framed things on the wall: an LA to New York map with a dotted line, a
  running race bib, a pinned photo strip that opens the Photos window.
- Rug under the desk and a desk lamp that the light switch also turns on.
- Sticky notes on the monitor edge that link to projects.
- Small life: steam off the coffee, a dog's ear twitching, the city
  window's lights changing with the visitor's time of day.
- Soccer ball or running shoes on the floor as extra clickable trinkets.

### Shelved

- USC game dates. The wall button is enough; `src/data/gamedays.ts` keeps
  its one confirmed date.
- First person mode (see "Ideas not built yet"). Javier may take it on after
  he is happy with the models.

### Still open from before

Push the branch. Spotify worker deploy and token. Copy approval. A test on a
real phone. The file names in the IDE tree are placeholders.

## Launch (2026-12-07)

Javier asked to ship the desk. Per his choice, the work laptop's READMEs
were trimmed to what the live homepage already said (summary, stack, a
short "how it works", the one public metric each). The full READMEs, drawn
from the unreviewed work pages, are in commit `9930735`; restore them after
his review and the employer publishing review. The desk copy (notes,
`me.txt`, reader, terminal replies) shipped as draft, built from facts
already on the About page.

## Feedback round after launch (2026-12-09)

Fixed: a × on the IDE's README tab returns to the shortcut hints; the
README code block was light in the light theme (the site's global `pre`
style won); "Back to desk" is near-opaque with a stronger border (no blur
or shadow: both stalled the zoom over the canvas); the reader's
About/Projects switch is gone (the desktop icons do it); links to other
sites and the resume open in a new tab (Base.astro) and other sites show
↗; the screen's page now sits on its own layer at its landed size, follows
the display with a transform and crossfades in from 45% to 90% of the
flight, and every screen is pre-drawn once while the desk is idle.

Phones: the h1 block (title, name, lead, About / Projects / Resume /
LinkedIn / GitHub / Email) shows above the desk; the stage is sized to the
desk; screens open as a full-page sheet; tapping an object leans the
camera in on it while its animation and note play, then eases back.

Ideas from the same round, waiting on Javier:
- Trinkets with their own small animation: scuba mask (licensed diver),
  the New 7 Wonders (has he been to all seven?), one per country visited
  (terracotta warrior for China). Needs his list of countries.
- Record player, bottom right: no hosting song files (copyright). Use the
  Spotify embed of a playlist of his, which is licensed for this; full
  tracks for signed-in Spotify listeners, previews for others.

## Trinket shelf (2026-12-09)

The books are gone; the shelf (now 0.76 wide) holds the plant, then
trinkets, each with a click animation (`trinkets` in scene.ts, run by
index.ts) and a note that opens below the shelf so it never covers the
animation:
- Scuba mask: lifted, it tips forward and drips seawater into a puddle.
- Globe for the New 7 Wonders: spins once while gold pins on the seven
  sites pop in turn. Its note carries the published Great Wall photo.
- Terracotta warrior (China): trembles, cracks, light shows through the
  cracks, then it is whole again.
- Lucky cat (Japan): waves its raised paw.
- Soccer ball: bounces lower and lower until it rests.
- Peru flag: waves, from the pole out.
Notes are draft copy. Photos for the other trinkets wait on Javier.

## About copy and wall items (2026-12-09)

- Title is "Lead Software Engineer" everywhere on the desk and the pages. IAM
  is left out of the title and intro on purpose; Javier will add it later.
- About and Projects copy is from Javier's own notes. StatStack is no longer
  being worked on, and Projects points to the work laptop.
- The monitor's reader is 80% wide (was the right half).
- The services tile is "110+ services onboarded" (operator), not 100+ (the
  shared client library).
- Wall, above the window: a work badge (`BADGES` in scene.ts, add an entry
  per company; our own lettering, no logo) and a violet NYU graduation cap.

Second round the same day:
- Javier's About and StatStack text is his own transcription. Fix spelling
  and plain grammar only; do not rearrange or reword it.
- Rambi versus a plain Claude Code session is not measured, so the 62% is
  described as one ticket, before and after tuning Rambi.
- The IDE tree has two group folders: `FICO` (rambi, rbac-operator) and
  `personal-project` (statstack).

## Photos, dogs, lamp, map (2026-12-10)

- Note photos: a .jpg in `public/photos/desk/` named `wonders`, `warrior`,
  `japan`, `gradcap` or `dogs-gameday` shows in that note at the next build
  (Desk.astro checks at build time). The globe falls back to the Great
  Wall photo. The dogs' bed photo moved from the Photos window to the dogs'
  note; on game day the note shows `dogs-gameday.jpg` when it exists.
- Dogs: click and Rambi lifts his head and looks around, Coco peeks and
  her tail thumps, then back to sleep. Their note sits beside them.
- Lamp: turned to reach over the desk, the shade opens the way the light
  points.
- Map: a plane flies LA to NYC, leaving a solid trail.
- Every trinket (`room.trinkets`) is animated by id; notes for things high
  on the wall open below them.

Third round (2026-12-09):
- Projects live only on the work laptop. The monitor has no Projects view;
  its icon, the About link and the phone button open the laptop.
- The room's screen drawings are made from the real pages (`mirror.ts`), so
  they follow layout changes. Do not hand-draw them again.
- Each session works in its own git worktree.

About layout (2026-12-09, branch `worktree-about-layout`, waiting on Javier):
portrait and opening sentence, four number tiles, a Los Angeles to Lead
timeline, three cards, and paragraphs two and three folded under "The longer
version". His sentences are unchanged. The standalone /about/ page is not
changed.
