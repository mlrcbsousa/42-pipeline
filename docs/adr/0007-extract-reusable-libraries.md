# 0007. Extract reusable libraries as repos run through the pipeline

- Status: Proposed
- Date: 2026-12-18
- Deciders: Manuel

## Context

Several projects vendor copies of the same code: `libft/` inside ft_printf, minitalk, push_swap,
fract-ol, cub3d and minishell; colour helpers in `ft_color`; MiniLibX setup in every graphics
project (already centralised as the `ghcr.io/mlrcbsousa/minilibx` image).

## Decision

When a pipeline run finds code that another 42 repo also carries, and that code is general
purpose, I will extract it into its own repo (for example `libft`, a graphics helper library),
keep a **library map** that says which repo uses which library at which version, and point new
projects at the map to pick what to pull in. The map lives in the private harness `42-learning`
pack, so agents read it before code; this repo links to it.

A submitted 42 project still carries its own copy: the school grades the repo as submitted, so
extraction never removes vendored code from a graded repo's history or default branch without a
separate decision.

## Consequences

- The audit (task 01) gains a check: vendored code that matches a library in the map.
- Library repos go through the same pipeline (README, docs site, CI, tests).
