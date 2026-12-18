# 0003. Agents open draft PRs without waiting; low-impact PRs auto-merge

- Status: Accepted (supersedes "agents never commit or push" in README and orchestrator)
- Date: 2026-12-18
- Deciders: Manuel

## Context

The orchestrator stopped at Step 1.5 until a human created the branch, and forbade commits.
With one cloud session per repo, that leaves every run waiting on Manuel.

## Decision

This is the default for the pipeline and for any agent harness running it:

1. The agent creates the branch itself (`linear_branch` from the registry, else
   `claude/<slug>-pipeline`), commits, pushes, and opens a **draft PR** without asking.
2. It runs the verification (audit re-run, CI, Makefile targets, docs build) and marks the PR
   ready when it passes.
3. It **squash-merges** when the PR is low impact and every check is green.

Low impact means the diff only touches: docs and README, `docs/adr/`, `.gitignore`, deletion of
committed subject PDFs, CI/Pages workflow files, registry/learnings/templates in this repo.

Everything else is left open for Manuel: any change to `.c/.h/.cpp/.hpp/.rs/.py` source,
Makefile behaviour changes, repo settings (visibility, archive, Pages), deleting non-PDF files,
anything outside the target repo, and any PR with a failing or missing check.

## Consequences

- Orchestrator Step 1.5 no longer waits; README "Agents should not commit" is replaced.
- Every merged PR is still a PR, so history and review stay possible after the fact.
