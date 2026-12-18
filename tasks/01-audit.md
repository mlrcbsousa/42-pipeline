# Task 01: Audit Repository

Assess the current state of the repository and produce a checklist of gaps.

## Context Needed

Read these files/paths from the repo:

```bash
cat README.md 2>/dev/null
cat Makefile 2>/dev/null
ls -la .github/workflows/ 2>/dev/null
ls docs/ 2>/dev/null
cat .gitignore 2>/dev/null
find . -name "*.c" -o -name "*.cpp" -o -name "*.h" -o -name "*.hpp" | wc -l
git remote -v
```

Also check the project registry for metadata about this project:
`context/project-registry.yaml` (relative to the prompt bundle root — same folder as `orchestrator.md`)

## Audit Checklist

Evaluate each area and mark as PASS, FAIL, or N/A:

### README

- [ ] README.md exists
- [ ] If the project **vendors** another project (e.g. `libft/` inside `ft_printf`), README explains the relationship, build order, and whether it is a copy vs submodule
- [ ] Has project title and description
- [ ] Has build/install instructions
- [ ] Has usage examples or demo
- [ ] Has badge for 42 grade (if known)
- [ ] Has link to project documentation (if docs exist)
- [ ] Has link to GitHub repo
- [ ] No school IP (subject PDF links, correction sheets)

### Makefile

- [ ] Makefile exists (N/A for non-C/C++ projects)
- [ ] Has `all` target
- [ ] Has `clean` target
- [ ] Has `fclean` target
- [ ] Has `re` target
- [ ] Uses `-Wall -Wextra -Werror` flags
- [ ] Does not relink (running `make` twice shows no recompilation)
- [ ] Has `NAME` variable
- [ ] Has `bonus` target (if project has bonus)

### Documentation

- [ ] `docs/` directory exists
- [ ] Has architecture or design overview
- [ ] Has function/module reference (for library projects)
- [ ] Has usage guide with examples
- [ ] Docs site is the Fumadocs template (ADR 0010), not MkDocs/VitePress; every page has a `description`
- [ ] Link previews: `og:title`, `og:description`, absolute `og:image` (1200×630, < 600 KB), `twitter:card=summary_large_image`, canonical, icons on every page and the demo (`make e2e` runs `meta.spec.ts`)
- [ ] No school names in titles, descriptions, preview cards (ADR 0011)

### CI/CD

- [ ] `.github/workflows/` directory exists
- [ ] Has build/test workflow
- [ ] Has docs deployment workflow (GitHub Pages)
- [ ] Pages workflow runs Playwright on the built site (PRs) and on the live site after deploy

### Graphics (only `category: graphics`)

- [ ] Clean clone builds without a vendored MiniLibX (`make` in `ghcr.io/mlrcbsousa/minilibx`)
- [ ] Builds with GCC 15 (`-std=gnu17`) or flag source fixes needed
- [ ] CI renders a screenshot headless; docs embed real screenshots or a GIF
- [ ] `fclean` cannot delete a MiniLibX it did not fetch
- [ ] Test scripts call the binary by its real `NAME` (case matters)
- [ ] Standard targets exist: `run`, `test`, `screenshots`, `docker`, `docker-shots`, `docs`, `help` (see task 07 table)
- [ ] `docs/assets/` has a PNG per mode and an interaction GIF, embedded in README and docs index
- [ ] Exit codes: no args, bad args and invalid input exit non-zero (`./prog; echo $?`). Usage that exits 0 is a source fix to flag
- [ ] Runs without a display: `env -u DISPLAY ./prog <valid args>` prints an error, not a segfault (`mlx_init()` returning NULL must be checked). Flag if not
- [ ] `make test` also opens every valid mode/map on Xvfb and checks it stays up (render smoke), not only argument checks

### Web Demo (only if `web_demo` is set)

- [ ] `web/` exists and `npm run build` passes
- [ ] Pages workflow deploys it; README links it

### Git Hygiene

- [ ] `.gitignore` exists
- [ ] `.gitignore` covers `*.o`, `*.a`, binary name, `.DS_Store`
- [ ] No compiled binaries in the repo
- [ ] No school IP PDFs in the repo
- [ ] No `.env` or secrets committed

### Blog Post

- [ ] Blog post exists in the **manuel.software** site repo at `content/blog/<project-slug>.mdx`

### Project Page

- [ ] Project detail page exists in the **manuel.software** site repo at `content/projects/<project-slug>.mdx`
- [ ] Frontmatter has `title`, `description`, `tech`, `category`, `github`, `featured`, `order`
- [ ] If missing, flag for creation during blog post task (05) or as a standalone stub

## Output

Produce a summary like this:

```
## Audit: [project-name]

README:       [PASS|FAIL] — [brief note]
Makefile:     [PASS|FAIL|N/A] — [brief note]
Docs:         [PASS|FAIL] — [brief note]
CI/CD:        [PASS|FAIL] — [brief note]
Git:          [PASS|FAIL] — [brief note]
Blog Post:    [PASS|FAIL] — [brief note]
Project Page: [PASS|FAIL] — [brief note]

Graphics:     [PASS|FAIL|N/A] — [brief note]
Web Demo:     [PASS|FAIL|N/A] — [brief note]

Sub-tasks needed: [list of 02-08 numbers]
```

This output drives the orchestrator's decision about which sub-tasks to run.

## No Commits

This task is read-only. Do not modify any files or make any commits.
