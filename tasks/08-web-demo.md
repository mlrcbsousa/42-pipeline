# Task 08: Browser Demo

Give a visual project a version that runs in the browser, deployed to GitHub
Pages, so the README, docs site and blog post can link to something people can
try in one click. Applies to registry entries with `web_demo` set.

Reference: `mlrcbsousa/fract-ol` `web/` (TypeScript + WebGL2, about 400 lines).

## Approach

- **Port, don't emulate.** Rewrite the core in TypeScript. For per-pixel work
  (fractals, ray tracers) one WebGL2 fragment shader replaces the C pixel loop
  and runs at 60 fps. For game loops (cub3D, so_long) use a 2D canvas or WebGL
  with `requestAnimationFrame`. WASM (emscripten) is a fallback when the C core
  is large and has no MiniLibX calls in its logic.
- **Match the C version first**: same formulas, colours, axis orientation and
  keys. Then add what the browser makes easy: smooth zoom/pan, pinch and drag,
  the view in the URL hash, and a short controls panel.
- **Capture built in**: `p` saves a PNG (`canvas.toBlob`), `v` records video
  (`MediaRecorder` on `canvas.captureStream`, MP4 where supported, else WebM).
  Create the WebGL context with `preserveDrawingBuffer: true`.
- **One file out**: esbuild bundles into a single `dist/index.html` with no
  runtime dependencies, so it works on Pages, as a Claude artifact, or offline.

## Layout

```
web/
  src/main.ts        renderer + input
  src/capture.ts     PNG + video
  src/boot.ts        entry
  index.template.html
  build.mjs          inlines the bundle into dist/index.html
  package.json       "build": "tsc --noEmit && esbuild ... && node build.mjs"
  tsconfig.json      strict
  README.md          keys table, build steps, known limits
```

## Deploy

Add `.github/workflows/pages.yml`: build `web/` on PRs, deploy `web/dist` with
`actions/upload-pages-artifact` + `actions/deploy-pages` on push to `main`.
If the repo also has a docs site, build the docs into the Pages artifact root and
copy `web/dist` to `demo/` instead, so one Pages site serves both.

Pages is off by default. Tell the human: Settings > Pages > Source: **GitHub Actions**.

Then link the demo: a "Try it in the browser" line at the top of the README,
`demo_url` in the registry, and the docs site nav.

## Check

- `npm ci && npm run build` passes.
- Headless Chromium (`--use-angle=swiftshader`) renders each mode with no console
  errors, and `p`/`v` produce files.
- Keys from the C version still work; `r` resets everything.
