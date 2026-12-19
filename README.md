# 42-pipeline

Prompts, templates and checks that take an old project repo to a documented, tested, hosted product,
and learn from every run.

- **Docs:** <https://mlrcbsousa.github.io/42-pipeline/docs/>
- **Demo board** (live version, CI and PRs of every site): <https://mlrcbsousa.github.io/42-pipeline/>
- **Updates** (what each run shipped and learned): <https://mlrcbsousa.github.io/42-pipeline/#updates>

`make help` lists the targets for working on the board and the docs (`make site`, `make e2e`).
## Quick Start

### From Desktop (Cursor / Claude Code)

When working on any 42 School project repo locally, point at the 42-pipeline clone:

```
Read and follow orchestrator.md from the 42-pipeline repo for this repository.
```

Example absolute path:

```
Read and follow /Users/manuel-sousa/Code/Business/42-pipeline/orchestrator.md for this repository.
```

### From Mobile (Claude Code Cloud)

Cloud sessions only see the **connected** repo. Use raw GitHub URLs to fetch prompts from this public repository.

When starting a session on a project repo, paste (replace `main` if your default branch differs):

```
Fetch and follow the orchestrator prompt from:
https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/orchestrator.md

For context files, fetch from the same repo:
- https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/context/project-registry.yaml
- https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/context/42-school-conventions.md
- https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/context/blog-style-guide.md
- https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/context/GITHUB-VERIFICATION.md

For each sub-task referenced by the orchestrator, fetch from:
https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/tasks/<filename>

Apply all instructions to the current repository.
```

### Run a Single Task

```
Fetch and follow https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/tasks/02-readme.md
Also fetch:
https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/context/project-registry.yaml
and https://raw.githubusercontent.com/mlrcbsousa/42-pipeline/main/context/42-school-conventions.md
```

## Pipeline Overview

```
orchestrator.md
  │
  ├── 01-audit.md      → Read-only assessment, produces gap checklist
  ├── 02-readme.md     → Creates/updates README.md
  ├── 03-makefile.md   → Standardizes Makefile targets and flags
  ├── 04-docs.md       → Generates docs/ folder (architecture, API, usage)
  ├── 05-blog-post.md  → Drafts blog post MDX for manuel.software
  ├── 06-deploy.md     → Sets up GitHub Actions CI + docs deployment
  ├── 07-graphics.md   → MiniLibX projects: build in the shared image, headless screenshots
  └── 08-web-demo.md   → Browser port (TypeScript/WebGL) deployed to GitHub Pages
```

The orchestrator runs the audit first, then only executes sub-tasks where gaps were found.

## File Structure

```
42-pipeline/    # repository root on GitHub
  README.md
  orchestrator.md
  tasks/
    01-audit.md … 08-web-demo.md
  templates/
    graphics/        # standard.mk, scripts/test.sh, scripts/screenshots.sh, CI + Pages workflows
    docs-fumadocs/   # Fumadocs docs site, link-preview cards, Playwright e2e, pages.yml (ADR 0010)
  docs/            # this repo's docs site pages (.mdx); docs/adr/ holds the decisions
  website/         # Fumadocs app that renders docs/ (from templates/docs-fumadocs)
  apps/
    dashboard/       # demo board: live version, CI, Pages and open PRs of every site, any git host (ADR 0013)
  docker/
    minilibx/        # ghcr.io/mlrcbsousa/minilibx: MiniLibX + Xvfb + cc42 + mlx-shot
  context/
    42-school-conventions.md
    project-registry.yaml
    blog-style-guide.md
    GITHUB-VERIFICATION.md
```

## What Each Task Does

| Task | Creates/Modifies | Git |
|------|------------------|-----|
| 01-audit | Nothing (read-only) | No |
| 02-readme | `README.md` | Human reviews/commits (suggested message in task) |
| 03-makefile | `Makefile` | Human reviews/commits |
| 04-docs | `docs/*.md` | Human reviews/commits |
| 05-blog-post | `content/blog/<slug>.mdx` in **site** repo | Human review required |
| 06-deploy | `.github/workflows/*`, `.gitignore` | Human reviews/commits |
| 07-graphics | `Makefile` MiniLibX fetch, CI in image, `docs/assets/*` | Human reviews/commits |
| 08-web-demo | `web/`, `.github/workflows/pages.yml`, README link | Human reviews/commits |

Agents create the branch, commit, push and open a draft PR without waiting, and squash-merge low-impact PRs once verification and CI pass (see `docs/adr/0003-autonomous-draft-prs-and-auto-merge.md`). Source-code changes and repo settings stay with Manuel.

## Batch Execution

1. Open each project repo in a separate Claude Code session  
2. Paste the mobile prompt (above) in each  
3. Each session runs independently and ends with a PR (merged when low impact, else left for review)  
4. Review blog post drafts before publishing  

## Updating the Registry

After running the pipeline on a repo, update `project-registry.yaml` status:

- `needs-audit` — pipeline hasn't run yet  
- `audited` — audit done, gaps identified  
- `readme-done` — README created/updated  
- `docs-done` — documentation generated  
- `blog-done` — blog post drafted  
- `complete` — all pipeline tasks done  

## Demo board

[`apps/dashboard`](apps/dashboard/README.md) shows every docs and demo site with the version it serves,
CI, the Pages deploy and open PRs. Repos with a `demo_url` in the registry are on it by default; add
repos from GitHub, GitLab or self-hosted Forgejo/Gitea in the page.

## Decisions

Architecture decisions live in [`docs/adr/`](docs/adr/README.md). Plans for a project repo go into that repo as an ADR PR.

## Safety

- The pipeline never modifies source code (`.c`, `.cpp`, `.h`, `.hpp`)  
- Prefer not deleting existing files (only creates or targeted infra edits)  
- Do not add school IP (subject PDFs, correction sheets)  
- Blog posts need human review before publication  
- The orchestrator is idempotent — safe to run multiple times  
