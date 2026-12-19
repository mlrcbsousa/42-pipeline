# Task 10: Extend (libraries, bonuses, mobile-first demo, sharing)

Run after tasks 01 to 08 pass on a repo. Decision: `docs/adr/0012-extend-after-the-standard.md`.
Read `context/learnings.md` and the private harness library map first.

## 1. Plan (one PR comment or `docs/adr/NNNN-extensions.md` in the repo)

List, each with an acceptance check:

- **Subject bonuses** the repo does not implement yet (read the bonus part of the subject from
  memory or the intranet; never commit the subject).
- **Extensions**: what turns the demo into a product (game loop, editor, levels, presets).
- **Library candidates**: code this repo shares with another repo, or general code worth its own
  repo. Add each to the library map with status `candidate`.

## 2. Pipeline first

Anything generic found while planning (a new control pattern, a test, a CI step) goes into the
owning task or template in 42-pipeline in its own PR before the repo PR.

## 3. Build

- Bonuses in the C/C++ source behind the subject's own interface (`make bonus` when the subject
  asks for it). Graded arguments and behaviour stay working.
- The web demo mirrors the bonuses and adds the extensions.
- **Mobile first**: every keyboard action has an on-screen control; touch gestures for camera
  or view; no hover-only UI; `viewport-fit=cover` and safe-area padding; buttons at least 44 px.
- **Capture and share**: vendor `canvas-capture-share` at a tagged version into
  `web/vendor/canvas-capture-share/` (copy `src/`, keep its `VERSION`). Wire: sharp PNG
  (re-render at the requested size), video record, share sheet with fallback links, and a
  share link that reopens the same view (camera position and angle in the hash).
  Fixed-resolution renderers scale an offscreen buffer for the snapshot.
- **Game levels**: a demo that grows into a game takes its levels from `grid-dungeon`
  (vendored like `canvas-capture-share`): seeded by level number, so `#quest=N` links rebuild
  the same level; difficulty is a pure `plan(level)` function the tests can call.
- **3D and Blender** (ADR 0014): if the repo is on the 3D audit page, add
  `assets/blender/<name>.py`, render or export it in CI with the pinned Blender LTS (never the
  distro package), commit the outputs, and add the 3D mode with `scene-kit` next to the
  existing demo. Demo UI reads the manuel.software design tokens.
- **Link previews** per learnings (OG/Twitter, 1200x630 JPEG < 600 KB, favicons, theme colour).

## 4. Verify

- `make`, `make bonus`, the repo's tests, norminette where it applies.
- Graphics bonuses: a `make test-bonus` target with headless pixel checks (see learnings), run in CI.
- Playwright on desktop and phone profiles: every on-screen control works, capture returns a
  PNG of the requested size, recording produces a non-empty video, share falls back when
  `navigator.share` is missing, `meta.spec.ts` passes.
- Screenshots of the phone layout in the PR.

## 5. Learnings

Add a row and any pitfalls to `context/learnings.md`; update the library map.

Add the run to `context/updates.yaml` (kind `extend`): shipped bonuses and extensions, proposed next steps, learnings and PRs.
