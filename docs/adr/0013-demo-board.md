# 0013. One demo board for every site, on any git host

- Status: Accepted
- Date: 2026-12-18
- Deciders: Manuel

## Context

Every repo now deploys docs and a demo that writes `version.json`. Manuel needs one place to see
which sites are live, which are behind their default branch, what CI says and which PRs are open,
like GitLab's merge request list. Some repos will live on GitLab or a self-hosted Forgejo, some
private.

## Decision

1. **Static page, no backend.** `apps/dashboard` in this repo, TypeScript bundled with esbuild,
   deployed to this repo's GitHub Pages. Every call runs in the browser against the host's REST API.
2. **Any host.** Adapters for GitHub (and Enterprise), GitLab (and self-managed) and
   Forgejo/Gitea. Repos are added in the page by URL and kept in `localStorage`, with
   export/import JSON to move them between devices.
3. **Tokens stay in the browser**, one per host, sent only to that host. None are stored in a repo
   or a server.
4. **Defaults from the registry.** Projects with `demo_url` or `docs_url` in
   `context/project-registry.yaml` are on the board without setup.
5. **Same standard as every demo**: manuel.software tokens, mobile first, link previews,
   Playwright on desktop and phones against mocked APIs, live re-test with `EXPECT_SHA`.

Why here: the registry it reads lives here, the repo is public so Pages is free, and nothing about
it is specific to one project. It moves to its own repo (ADR 0007) when the pipeline and the
private harness merge (ADR 0006), or earlier if Manuel creates one.

6. **Updates feed.** Every iteration is recorded in `context/updates.yaml` (shipped, proposed,
   learnings, PRs) and shown as the board's Updates tab and an Atom feed. Runs append to it.

## Consequences

- Self-hosted servers must serve the API over https and allow CORS from the board's origin
  (README shows the Forgejo `[cors]` block). An http-only LAN server needs the board run locally.
- Unauthenticated GitHub allows about five repos an hour, so a read-only token is expected.
- Every new demo must keep writing `version.json` with the full `sha`, or it shows as down.
