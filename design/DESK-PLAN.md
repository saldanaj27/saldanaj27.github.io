# Desk homepage: handoff plan

The homepage becomes a 3D replica of Javier's desk. Objects are clickable and
lead to the existing pages. Status: greybox built on `desk-3d` (tasks 1 and
most of 2), waiting on Javier's review.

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
- Build after the main scene works.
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
- The existing refresh is not working: `SPOTIFY_REFRESH_TOKEN` is not set and
  GitHub disabled the scheduled workflow for inactivity.

## Tasks

1. **Greybox.** three.js scene with plain boxes in the right places, fixed
   camera with slight pointer movement, hover highlight, click opens a panel.
   Stop here for review.
2. **Camera and panels.** Zoom to the clicked object. Escape and a back button
   return to the desk.
3. **Models.** Low-poly style, one palette from `src/styles/global.css`. Dogs
   breathe slowly. Check the license of any downloaded model and credit it.
4. **Content.** Wire in the copy below.
5. **Fallbacks.** Without WebGL or JavaScript, show the current homepage. On
   phones, try a simplified view, or a still image with a list of links.
6. **Accessibility.** Every object is also a keyboard-reachable button with a
   label. Respect `prefers-reduced-motion`. Light and dark themes both work.
7. **Performance.** Text and nav render first, 3D loads after. Aim for under
   2 MB of 3D assets.
8. **Review and ship.** Test desktop and phone, then Javier approves the merge.

## Blocked on Javier

- A Cloudflare account and the Spotify refresh token.
- Rambi screenshots (see rules).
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
