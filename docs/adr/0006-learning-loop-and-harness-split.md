# 0006. Learning loop across repos, with 42-pipeline and the private harness kept split

- Status: Accepted
- Date: 2026-12-18
- Deciders: Manuel

## Context

Two repos hold the agent setup: this public `42-pipeline` (orchestrator, tasks, templates,
registry, learnings) and the private `mlrcbsousa/harness` (AI Skills Harnesser core plus the
`42-learning` pack). The goal is a pipeline that needs less human input with every repo it runs on.

## Decision

I will run the pipeline one repo at a time in a loop:

1. Run the orchestrator on the next repo in the registry order (ADR 0001).
2. Get its PRs through verification and CI; merge per ADR 0003.
3. Write what had to be fixed by hand into this repo (`context/learnings.md`, the owning task or
   template) and, for agent behaviour, into the private harness. Both may be pushed or merged
   without asking once verification passes.
4. The next repo's run pulls the latest of both, so it starts from the improved pipeline.

The two repos stay split until every 42 repo has been through the loop. Then they merge into
the harness (as a `42-pipeline` pack, next to `42-learning`). Until then every session that
works on a 42 repo loads both: the harness via `./up.sh install --packs 42-learning`, and this
repo by clone or raw URL. A Claude Code plugin that bundles both is the planned way to make that
one step.

## Consequences

- Human review drops from every PR (now) to only source changes and repo settings.
- Public prompts never include private paths, eval sheets or the AI-use policy page; those stay
  in the harness.
