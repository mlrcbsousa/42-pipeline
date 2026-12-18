# 0001. Pipeline plan and rollout for all 42 repos

- Status: Accepted
- Date: 2026-12-18
- Deciders: Manuel

## Context

The pipeline (orchestrator + tasks 01–08) was proven on cub3d and fract-ol. A read-only audit of the
37 public 42 repos (README, Makefile, `docs/`, workflows, `.gitignore`, tests, committed PDFs) showed:

- Most repos have a 0–3 line README, no `docs/`, no CI. Only `matrix` (cargo doc to Pages) and
  `camagru.public` (Docker, `ci.yml`, rich `docs/`) are close to the target.
- 36 subject/correction PDFs are committed across 21 public repos (see ADR 0004).
- 17 repos were private and unreadable from a cloud session (see ADR 0005).

## Decision

1. **Central, reusable pieces.** CI and docs builds live in this repo as templates/reusable
   workflows; project repos keep a thin caller so one fix updates every repo.
2. **Docs sites** use VitePress (ADR 0002).
3. **Every project gets:** README, `docs/` site on Pages, CI that runs every Makefile target the
   README mentions, a one-command run (`make run` / `make docker`), and a visual (screenshot or
   GIF generated in CI: Xvfb for MiniLibX projects, VHS for terminal projects).
4. **Grouped repos** (CPP-Module-00…08, python-0…4, piscine-dl-*, piscine-ds-*) get one shared
   hub site instead of one site each.
5. **Agents run unattended** and open draft PRs (ADR 0003).

## Rollout

Pilot and reference repos first: finish cub3d and fract-ol completely (standing priority), then:

| Wave | Repos | Main needs |
|------|-------|------------|
| 1 showcase | minishell, Inception, matrix, camagru.public | minishell: CI with `libreadline-dev` + `testing.sh`, `docker run -it`, VHS GIF. Inception: move root notes into `docs/`, `make re`, `docker compose config` CI. matrix: add fmt/clippy/test CI, keep cargo doc. camagru.public: VitePress over existing `docs/`. |
| 2 core | libft, ft_printf, get_next_line, push_swap, minitalk, Philosophers, ft_containers, Born2beRoot, inception-of-things | READMEs, `api.md` for libraries, CI with tests (GNL over several `BUFFER_SIZE`, philo with `-fsanitize=thread`, push_swap with checker), VHS GIFs, Born2beRoot notes into `docs/` + shellcheck. |
| 3 groups | CPP modules, Python piscine, DL/DS piscines | Matrix CI over `ex*/`, flake8 + testers, short README per module, one hub site per group. |
| skip | 42piscine, c02, c10–c13, ft_color, 42_Collaborative_resume, call-me-maybe, legacy copies | Hygiene only (PDFs, archive duplicates). |

`webserv` and `ft_transcendence` live in teammates' repos: blog post only.

## Consequences

- Registry gains entries for the remaining repos, with `status: skip` or `archived` where they
  are not pipeline targets.
- A wave starts only after the previous wave's learnings are merged into `context/learnings.md`.
