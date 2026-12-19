# 0014. Blender assets and a shared scene kit for 3D demos

- Status: Accepted
- Date: 2026-12-19
- Deciders: Manuel

## Context

Manuel asked to use Blender and his own libraries for renderers and UI, and to audit which
repos gain from it, the raycaster and the pong game first. Demos today draw with 2D canvas and
hand-made pixel art. Nothing in the pipeline builds 3D assets or shares a 3D renderer.

## Decision

1. **Assets are code.** Every Blender asset comes from a `.py` script committed under
   `assets/blender/` of the repo that uses it. A run is `blender -b -P <script> -- <out>`, so
   the same script gives the same file. No hand-made `.blend` files in git.
2. **Official Blender LTS in CI.** A workflow downloads the pinned Blender LTS tarball and
   renders or exports. Distro builds are not used: the Ubuntu 4.0 package cannot export glTF
   (missing Draco library) and has no denoiser. Outputs (PNG textures, sprite sheets, `.glb`) are
   committed so the demo build never needs Blender.
3. **One scene kit.** A new library `scene-kit` (three.js, TypeScript) holds what every 3D demo
   repeats: glTF loading, a mobile performance preset (pixel ratio cap, shadow off on low end),
   touch orbit and joystick input, and a capture hook for `canvas-capture-share`. Demos vendor it
   like `grid-dungeon` (ADR 0007).
4. **Design tokens.** Demo UI (HUD, menus, buttons) reads the manuel.software design system
   tokens, so every demo looks like one portfolio.
5. **2D stays.** The C or graded behaviour is never replaced. A 3D view is an extra mode next to
   the existing demo, and its Playwright tests check it renders on desktop and phone.

## Consequences

- The ranked audit is on the "3D audit" docs page. Work goes in that order.
- New task step in task 10: if the repo is on the audit list, add its Blender script and scene.
- `scene-kit` needs its own repo, created by Manuel like `canvas-capture-share`; until then it
  lives in `libs/scene-kit` here.
