# Ideas (internal, not linked anywhere on the site)

Scratch notes from working sessions. Lives at the repo root on purpose, not
under `src/`, so Astro never builds it into the site and it never appears in
the sitemap or nav. Public repo, so it's visible to anyone browsing GitHub,
just not part of the live site.

## Status as of 2026-12-06

- Work (`/work/`) is pulled from nav and set back to `noindex` while Javier
  reviews the written copy. Pages still exist at their URLs
  (`/work/rambi/`, `/work/authorization-platform/`, etc.), just unlinked and
  unindexed.
- UID Generation Service callout removed from `/work/` entirely.
- Homepage metric strip trimmed back to 4 tiles: `1M+ daily auth requests`,
  `30+ services consuming`, `2h → 8m RBAC provisioning`, `62% cheaper Rambi
  planning`. (Dropped the Rambi test-count and bug-count tiles.)
- Rambi project page shipped, replacing the stale AI-SDLC page.
- Resume PDF updated to the `general` bucket variant from the career dir.

## UX fixes

**Shipped:**
- Skip-to-content link (keyboard/screen-reader a11y).
- `twitter:card` meta to match the existing `og:` tags.

**Backlog, needs a decision or an asset:**
- `og:image` — no share-preview image exists anywhere on the site. Needs an
  actual designed asset before it can ship.
- Prev/next navigation between work pages (currently only a "Related:"
  footer link on some pages) so the case studies read as a connected series.
- Command palette (⌘K) to jump to Work / About / Resume / GitHub from
  anywhere. Fits the mono/text-driven aesthetic already in place.

## Front-page creative element ideas

Looking for something beyond a static metric strip, tied to the actual
subject matter rather than decoration for its own sake:

1. **Interactive policy evaluator.** Visitor picks a "role," the page
   visibly walks through an allow/deny decision the way the real OPA system
   does, client-side, instant. Demonstrates the subject matter instead of
   describing it.
2. **System diagram as the hero.** Small interactive node graph (same style
   as the SVGs already used on work pages), each node a project, clicking
   routes to that page. Could replace or sit above the metric strip.
3. **Terminal easter egg.** Press `/` anywhere to open a tiny fake CLI
   (`whoami`, `resume`, `contact`, `work`) styled like the site. Discoverable
   rather than forced on every visitor.
4. **Real build/deploy strip.** Small, honest "last deployed Xh ago, build
   #N" readout from the site's own GitHub Actions data. Matches the
   real-infra brand rather than an invented flourish.
5. **Subtle scroll-reveal** on section transitions, respecting
   `prefers-reduced-motion` like the photo deck already does.

**Stock-ticker-style metric strip** (Javier's idea): once there are enough
metrics, have them scroll/wrap across the page like a stock ticker, with
up/down direction indicators per value. Blocked on data, not design: this
needs a *history* of each metric over time to compute a direction, not just
the current value. Would need a small scheduled job (same pattern as the
existing Spotify fetch workflow) snapshotting metrics periodically before
this is worth building — an arrow that's always flat because there's no real
history would read as fake.

## Adjacent idea (not website work)

A separate side-project sketch — open-source "input-shaping" agent skills
(prompt restructuring, context compaction) plus a local eval harness and
eventually a public opt-in savings leaderboard — is written up in the
private career dir, not here, since it isn't site content:
`~/Documents/career/projects/ideas/agent-efficiency-skills.md`. Exploring
stage only, nothing built.
