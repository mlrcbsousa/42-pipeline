# 0008. Fork team projects into my account

- Status: Accepted
- Date: 2026-12-18
- Deciders: Manuel

## Context

`webserv` (`gleal42/webserv`) and `ft_transcendence` (`brhaka/42-transcendence`) are group
projects hosted by teammates. The pipeline cannot open PRs, add CI or deploy Pages there.

## Decision

I will fork both into `mlrcbsousa/` and run the pipeline on the forks. The registry `repo` field
points at the fork; `upstream` records the original. Docs and demos credit the team.

## Consequences

- Fork changes are mine; nothing is pushed upstream without the team.
