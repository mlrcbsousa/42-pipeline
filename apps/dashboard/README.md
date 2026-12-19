# Demo board

One page that shows every hosted docs and demo site: the version it serves, whether that is the
head of the default branch, CI on that branch, the last Pages deploy, and the open pull or merge
requests with their review state, check dots, age, comments and author.

Live: <https://mlrcbsousa.github.io/42-pipeline/> (after Pages is enabled for this repo).

![Demo board](assets/screenshot.png)

## What it tracks

| Column | Source |
|---|---|
| `live = head` / `behind` / `deploying` / `down` | the site's `version.json` (`{version, sha, built}`, written by every demo build) compared with the default branch head |
| CI dots next to `main@sha` | GitHub check runs, GitLab pipeline jobs, Forgejo/Gitea commit statuses |
| `Pages sha` | last `github-pages` deployment and its status (GitHub only) |
| PR rows | open PRs/MRs: draft, needs-review, approved or changes, one dot per check, age, comments |

Default repos come from `context/project-registry.yaml` at build time: every project with a
`demo_url` or `docs_url`. Add one there and the next deploy shows it.

## Layout

The board opens **compact**: one line per repo with its site state, CI and open PR count. Tap a row to
expand it (it stays open after a reload). **Compact / Full** switches every row and is remembered in
this browser; `?view=compact` or `?view=full` sets it from a link.

- Every row, compact or expanded, has **Docs** and **Demo** icon buttons.
- The circles under the summary are one per repo (worst of site, CI and deploy); tap one to open
  that repo.
- **Expand all / Collapse all** acts on the rows the filter shows. The **Filter** box (`/` to focus,
  Escape to clear, `?q=` in a link) matches name, path and host.

## Updates feed

The **Updates** tab (`#updates`) is a product-update changelog of every pipeline iteration: what
shipped, what is proposed next, and which learnings went into the pipeline or the harness, with
PR links. **Next up** collects every open proposal by repo. The same data is served as an Atom
feed at `updates.xml`.

Source: `context/updates.yaml`. Each pipeline run adds an entry in its learnings PR
(`orchestrator.md`); the build fails on a malformed entry.

## Add any repo

**+ Add repo** takes a repo URL from any server: `github.com`, GitHub Enterprise, `gitlab.com`,
self-managed GitLab, Forgejo, Codeberg or Gitea. The host type is detected (Forgejo/Gitea answer
`/api/v1/version`, GitLab `/api/v4/version`), or pick it. Give the demo URL to track its live
version, and a token for private repos.

- Tokens: one per host, stored in this browser's `localStorage`, sent only to that host's API.
  Use read-only tokens: GitHub fine-grained with Contents, Pull requests, Checks, Deployments,
  Metadata read; GitLab `read_api`; Forgejo/Gitea `read:repository`.
- GitHub without a token allows 60 requests an hour, about five repos. Add a token.
- The line under the summary says which token is in use, whose it is and the requests left
  (`GitHub: token of <login> · 4,987/5,000 left`), or that a token was rejected. A token has its
  own quota, so saving one lifts a token-less rate limit at once, without a reload.
- Moving devices: **Tokens & sync** exports your repos as JSON (no tokens) to paste elsewhere.
- Deep link: `?add=<repo url>&demo=<site url>&docs=<site url>` opens the form filled in.

### Self-hosted servers

The board is a static page, so the browser calls each API directly. A self-hosted server must:

- be on `https` (an `http` server on a LAN is blocked from an `https` page; run the board
  locally with `npm run serve` instead);
- allow CORS from the board's origin. Forgejo/Gitea `app.ini`:
  ```ini
  [cors]
  ENABLED = true
  ALLOW_DOMAIN = https://mlrcbsousa.github.io
  HEADERS = Content-Type,User-Agent,Authorization
  ```
  GitLab's API answers CORS for token requests by default. A demo site on its own host must
  send `Access-Control-Allow-Origin` for `version.json` (GitHub Pages does).

## Develop

```sh
npm ci
npm run build          # dist/ (SITE_URL=... to change the canonical URL)
npm run serve          # http://localhost:8010
npx playwright test    # mocked GitHub, GitLab and Forgejo; desktop, Pixel 7, iPhone 14
npm run og             # re-render assets/og.jpg from assets/screenshot.png
```

CI: `.github/workflows/dashboard.yml` builds, tests, deploys `main` to Pages and re-tests the
live URL with `EXPECT_SHA`.
