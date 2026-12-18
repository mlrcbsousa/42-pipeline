# Task 07: Graphics Projects (MiniLibX)

Make a MiniLibX project build with one command anywhere, render headless in CI,
and show real screenshots in its docs. Applies to registry entries with
`category: graphics` (fract-ol, cub3D; so_long, FdF and miniRT if added).

Skip this task for every other category.

## The shared image

`docker/minilibx/` in this repo builds `ghcr.io/mlrcbsousa/minilibx`:

- MiniLibX for Linux pinned to `f07d00f`, installed system-wide (`-lmlx` and
  `<mlx.h>` resolve) and kept at `/opt/minilibx-linux` (`$MLX_DIR`).
- `cc42`: gcc with `-std=gnu17 -Wno-incompatible-pointer-types -Wno-unused-result`,
  the flags 2021-era 42 code needs on GCC 13 to 15.
- `mlx-shot`: runs a program on Xvfb and saves a PNG, or a GIF driven by keys
  (`-k "w w Right"`) and mouse buttons (`-c "4@500,500"`, 4 = scroll up).
- norminette, valgrind, clang, ffmpeg, ImageMagick, xdotool.

## The standard (every graphics repo ends up with this)

| Piece | Requirement | Template |
| --- | --- | --- |
| Build | `make` works on a clean Linux clone: pinned MiniLibX fetch, `MLX_DIR ?=`, `-std=gnu17` | `templates/graphics/standard.mk` |
| Docker | `make docker` builds and tests in `ghcr.io/mlrcbsousa/minilibx`; `make docker-shots` renders the images | `standard.mk` |
| Tests | `make test` runs `scripts/test.sh`: bad arguments print usage and exit non-zero; each mode opens and draws on Xvfb | `templates/graphics/scripts/test.sh` |
| Screenshots | `make screenshots` runs `scripts/screenshots.sh` with `mlx-shot`: PNG per mode + one GIF of interaction, committed to `docs/assets/` | `templates/graphics/scripts/screenshots.sh` |
| Other targets | `make run`, `make help`, `make docs`; `fclean` removes only the fetched `mlx/` | `standard.mk` |
| Docs | Fumadocs site in the manuel.software design system (ADR 0010): `docs/*.mdx` with a `<Hero>` home, usage, architecture, development | `templates/docs-fumadocs/` |
| Link previews | Every docs page and the demo: Open Graph + Twitter `summary_large_image`, absolute URLs, canonical, description, icons, a 1200×630 JPEG card under 600 KB in the manuel.software layout | `templates/docs-fumadocs/web/scripts/og.mjs`, `meta.spec.ts` |
| E2E | Playwright on the built site for every PR (served under the Pages base path) and on the live site after deploy, with a version check (`demo/version.json` = deployed SHA) | `templates/docs-fumadocs/web/e2e/` |
| README | Hero GIF, screenshot table, links to docs and demo, targets table | task 02 |
| CI | `ci.yml` in the image: build, no relink, norminette, `make test`, `make screenshots`, upload artifact | `templates/graphics/.github/workflows/ci.yml` |
| Pages | `pages.yml`: docs at `/`, browser demo at `/demo/` (task 08), deploy only after Playwright passes | `templates/docs-fumadocs/workflows/pages.yml` |

Reference implementations: `mlrcbsousa/fract-ol` (all of it, plus the demo) and
`mlrcbsousa/cub3d`. Copy the templates, then adapt arguments, keys and paths.

## Context Needed

```bash
grep -n -i "mlx" Makefile
ls mlx minilibx* 2>/dev/null
ls .github/workflows/ 2>/dev/null
grep -rn "mlx_hook\|mlx_key_hook\|mlx_mouse_hook" --include=*.c . | head
```

## Steps

### 1. Build without a vendored MiniLibX

Old repos rarely vendor MiniLibX, so a clean clone fails with `mlx.h: No such file`.
Pick the pattern that matches the Makefile:

- **Links with plain `-lmlx`** (expects it installed): nothing to change; the image
  provides it. For local builds, document `docker run --rm -v "$PWD:/src" ghcr.io/mlrcbsousa/minilibx make CC=cc42`.
- **Uses a local `mlx/` folder**: make the path overridable and fetch it pinned:

  ```make
  MLX_DIR  ?= mlx
  MLX_REPO  = https://github.com/42Paris/minilibx-linux.git
  MLX_REF   = f07d00f07c5c652223f505b526f84dab73cf2598

  ${MLX_DIR}:
  	git clone --quiet ${MLX_REPO} ${MLX_DIR}
  	git -C ${MLX_DIR} checkout --quiet ${MLX_REF}
  ```

  In the image, run `make MLX_DIR=/opt/minilibx-linux` to skip the clone.
  `fclean` must only delete a copy it fetched: `[ "${MLX_DIR}" = mlx ] && rm -rf mlx`.

### 2. Modern compilers

- GCC 15 defaults to C23, where MiniLibX's `int (*f)()` hook type means "no
  arguments". Build MiniLibX, libft and the project with `-std=gnu17`.
- Hooks that take `t_app *` instead of `void *`, and ignored `write()` results,
  fail under `-Werror`. Fixing the code is a source change: flag it under
  "Manual Review Needed" and use `CC=cc42` in CI meanwhile.

### 3. CI in the image

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    container: ghcr.io/mlrcbsousa/minilibx:latest
    steps:
      - uses: actions/checkout@v4
      - run: make CC=cc42            # or: make MLX_DIR=/opt/minilibx-linux
      - run: norminette $(git ls-files '*.c' '*.h' | grep -v '^mlx/')
      - run: mlx-shot docs/assets/screenshot.png -- ./<NAME> <args>
      - uses: actions/upload-artifact@v4
        with: { name: screenshot, path: docs/assets/ }
```

### 4. Screenshots and GIFs for the docs

Use the registry's `screenshot_cmd` when set. MiniLibX windows set no
`_NET_WM_PID`, so pass `-n <window title>` when sending keys. Examples:

```bash
mlx-shot -s 1000x1000 docs/assets/mandelbrot.png -- ./fractol Mandelbrot
mlx-shot -s 1000x1000 -c "4@700,350 4@700,350 4@700,350" docs/assets/zoom.gif -- ./fractol Mandelbrot
mlx-shot -n cub3d -k "w w w Right Right a d" docs/assets/walk.gif -- ./cub3D maps/example.cub
```

Commit the images under `docs/assets/` so the README and docs site can embed them.

### 5. Audit traps seen in cub3D

- Test scripts calling the binary with the wrong case (`./cub3d` vs `./cub3D`).
- `make test` targets that point at a script path that doesn't exist.
- Usage errors exiting 0. Report it; don't fix source code here.

## Output

List changed files, the build command CI uses, the generated images, and any
source fixes left for the human.
