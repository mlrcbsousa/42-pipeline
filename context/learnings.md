# Pipeline learnings

Read this before running the pipeline on a repo. Each run adds what it taught us,
and the lesson is folded into the task files it affects.

## Run log

| Repo | Date | PRs | Result |
| --- | --- | --- | --- |
| cub3d | 2026-12-18 | cub3d #19, #20, #21 | Docs site, CI in image, screenshots + GIF, `make docker` |
| fract-ol | 2026-12-18 | fract-ol #1, #2 | Full 01–08 run; WebGL demo at `/demo/`; reference for `templates/graphics/` |

## Build and CI (graphics)

- Old repos never vendor MiniLibX. Fetch it pinned (`f07d00f`), with `MLX_DIR ?=` so CI can use the prebuilt copy in `ghcr.io/mlrcbsousa/minilibx`. (task 07)
- GCC 15 defaults to C23 and GCC 14+ rejects `t_app *` hooks: `-std=gnu17 -Wno-incompatible-pointer-types` on Linux. Flag the real fix (hooks take `void *`) for the human. (task 07)
- `fclean` must only delete the fetched `mlx/`, never `$(MLX_DIR)`. (task 07)
- A CI job that uses the image fails until the image is published and the GHCR package is public. Merge 42-pipeline first.
- MiniLibX windows have no `_NET_WM_PID`: find them by title (`mlx-shot -n`).
- Test scripts sometimes call the binary with the wrong case (`./cub3d` vs `./cub3D`). Audit this.

## Docs sites and web demos

- **One Pages site per repo.** A repo has one GitHub Pages site, so docs and demo share it: MkDocs at `/`, the demo at `/demo/`. Two workflows that each deploy Pages overwrite each other; use one `pages.yml` that builds both into `site/`. (task 08)
- **Pages is off by default** and the agent cannot turn it on. The first deploy fails with "Ensure GitHub Pages has been enabled". Tell the human up front: Settings > Pages > Source: GitHub Actions, then re-run the deploy. Do it before merging, not after.
- **Relative links inside MkDocs**: with directory URLs, a page at `/web/` must link `../demo/`, not `demo/`. Set `validation.links.unrecognized_links: ignore` so links to the non-MkDocs `/demo/` pass `--strict`.
- **Screenshots from the real binary**, rendered in CI with `mlx-shot`, beat hand-made images: they prove the build works and stay current. Commit them to `docs/assets/` so the README renders on GitHub too.
- **Demo as one HTML file** (esbuild bundle inlined) works on Pages, as a Claude artifact preview, and offline. Inside a Claude artifact, downloads need the `downloads` capability; the code falls back to `<a download>` elsewhere.
- **Port, don't emulate**: one WebGL fragment shader replaced the C pixel loop at 60 fps. Match the C version first (formulas, colours, axis flips, keys), then add browser extras (pinch, capture, shareable URL).
- **Make `r` reset everything** (view, palette, iterations, parameters), not only the view; users expect it.

## Process

- Run the whole pipeline (01–08) in one PR per repo; a partial PR (only the demo) leaves the repo half-standard.
- Stacked PRs: when the base PR merges, retarget the next PR to `main` and merge `main` in.
- Blog posts go to `mlrcbsousa/manuel.software` (`content/blog/<slug>.mdx`) with a project page (`content/projects/<slug>.mdx`) that links the docs site and demo. Don't invent first-person anecdotes; keep claims to what the code shows.
