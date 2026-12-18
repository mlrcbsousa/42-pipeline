# 0009. Docs and demos move from GitHub Pages to self hosting later

- Status: Proposed
- Date: 2026-12-18
- Deciders: Manuel

## Context

Docs and demos deploy to `mlrcbsousa.github.io/<repo>/`. The 42-learning harness already plans
visual slices on subdomains of `manuel.software`, and the hosting move is tracked as Linear
MAN-76 (target: Coolify on the hips host).

## Decision

Keep GitHub Pages until every repo has a verified site. Build output stays a static folder
(`site/`), versioned by release tag, so the host can change without touching the projects. Each
site gets Playwright smoke tests against the deployed URL, so the move can be checked the same
way. Once MAN-76 is done, a later ADR sets the subdomain scheme and switches the deploy job.

## Consequences

- No Pages-specific features (beyond the deploy action) in project repos.
