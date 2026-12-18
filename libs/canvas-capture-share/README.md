# canvas-capture-share

Sharp snapshots, video recording and sharing for a `<canvas>` demo, in one dependency-free
TypeScript file.

- **Snapshot**: re-renders the canvas at up to 3840 px on the long side through your own render
  callback, so the PNG is sharp, then restores the canvas.
- **Record**: `MediaRecorder` on `canvas.captureStream()`, MP4 (H.264) first because WhatsApp,
  Instagram and iOS play it, WebM otherwise. Bitrate follows the canvas size; stops after
  `maxSeconds`.
- **Share**: the Web Share API with the file on phones (share sheet: WhatsApp, Instagram, X…);
  elsewhere a sheet with save, copy link and share links (WhatsApp, X, Bluesky, LinkedIn,
  Facebook, Reddit). Links share the page URL, so the page's link preview is the picture.
- Mobile-first bottom sheet, 44 px targets, safe-area padding. Theme with `--ccs-bg`,
  `--ccs-fg`, `--ccs-line`, `--ccs-accent`, `--ccs-font`.

```ts
import { createCaptureShare } from "./vendor/canvas-capture-share/index";

const cs = createCaptureShare({
  canvas,
  render: () => draw(true),               // draw one frame at the canvas's backing size
  name: () => "fractal-mandelbrot",
  share: () => ({ title: "Fractal explorer", text: "Look at this", url: location.href }),
  onRecordingChange: (on) => recButton.setAttribute("aria-pressed", String(on)),
});
snapButton.onclick = () => cs.snapshot();
recButton.onclick = () => cs.toggleRecording();
shareButton.onclick = () => cs.shareLink();
```

## Vendoring

Copy `src/index.ts` to `web/vendor/canvas-capture-share/index.ts` and `VERSION` next to it.
A demo never edits its copy; fixes land here first, then every demo re-copies.

Source of truth lives in `42-pipeline/libs/` until it moves to its own repository.
