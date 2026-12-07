# Desk homepage: handoff plan

The homepage becomes a 3D replica of Javier's desk. Objects are clickable and
lead to the existing pages. Status: tasks 1 to 7 are built on `desk-3d`.
What is left is under "Blocked on Javier", then his review and the merge.

Code: `src/components/Desk.astro` (markup, panel copy, styles),
`src/scripts/desk/scene.ts` (models), `src/scripts/desk/index.ts` (camera,
input, animations), `src/data/gamedays.ts`, `worker/spotify/`.

## Decisions

- Some form of 3D. The exact style is open to experiment.
- The desk is the front door. The top nav and the plain pages stay.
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
- Content is hand-written. Never generate it from the career directory.
- No USC logos. Jacket and dog jerseys use plain cardinal and gold.

## Objects

| Object | Position | Click result |
|---|---|---|
| Work laptop | Left | Zooms in, three projects on the screen |
| Monitor | Center | Zooms in, intro and metric dashboard |
| Personal laptop | Right | Zooms in, about me and what I'm listening to |
| Controller | Beside monitor | Current games |
| Poker chips | On the mouse pad | One stack is cut in two and shuffled back together, one-line note |
| Coffee and banana | In front of monitor | One-line note |
| Game day button | Wall or corner | Toggles the USC theme |
| USC jacket (game day only) | Hung on the wall | One-line note |
| Window | Wall, left of the desk | Shows New York. Click and the blind drops, then lifts on Los Angeles (and back) |
| Light switch | Wall, above the work laptop | Toggles the site's light and dark theme. Room colors do not change yet |
| Rambi and Coco on their bed | Floor, close beside the desk on the left | Note and photos |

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
- Photos of Rambi and Coco for the dogs' panel. It shows the note only.
- Approval of the draft copy below.
- USC game dates for `src/data/gamedays.ts`.
- Work page rewrite. Those pages are unlinked and `noindex` until reviewed, so
  the work laptop must not link to them on the live site before then.

## Draft copy (not yet approved)

**Hint on load:** This is my desk. Click around.

**Monitor:** I build identity and authorization infrastructure, and the AI
agent tooling my team ships with.
Tiles: 1M+ daily auth requests · 30+ services consuming · 2h → 8m RBAC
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
