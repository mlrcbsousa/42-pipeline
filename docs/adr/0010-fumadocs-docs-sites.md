# 0010. Docs sites use Fumadocs with the manuel.software design system

- Status: Accepted (supersedes 0002)
- Date: 2026-12-18
- Deciders: Manuel

## Context

ADR 0002 picked VitePress. Before any repo migrated, Manuel asked for a shadcn-style docs template
that uses the manuel.software design system (a Claude artifact with `tokens.json` and a README).
manuel.software itself is moving to Next.js with shadcn/ui, so a React docs stack can reuse its
tokens, fonts and icons directly. Shared links to the sites also showed bare previews (no image,
title or description) in chat apps.

## Decision

- Every project docs site is **Fumadocs** (Next.js static export, Tailwind 4, TypeScript), from
  `templates/docs-fumadocs/`. Project content stays in `docs/*.mdx` plus `docs/meta.json`; the
  template's `website/` app syncs it in at build time.
- Styling follows the manuel.software design system: Host Grotesk and JetBrains Mono, cobalt
  accent, hairlines instead of cards, square corners except buttons and inputs, the `~/>` mark.
- `basePath` and the site URL come from `DOCS_BASE_PATH` and `SITE_URL`, so a rename (ADR 0011) or
  a move to self hosting (ADR 0009) needs no code change.
- Every page and the demo carry full link previews: title, description, canonical URL, absolute
  1200x630 JPEG under 600 KB (rendered once by `web/scripts/og.mjs` and committed), Open Graph and
  `summary_large_image` Twitter tags, favicons, apple-touch-icon and theme colour.
- One `pages.yml` builds docs and demo, runs Playwright against the built site, deploys on `main`,
  then runs Playwright again against the live URL and checks the deployed `version.json` SHA.
- No school names in site titles, cards or preview text (ADR 0011).

## Consequences

- cub3d (PR 25) and fract-ol (PR 4) are the reference migrations; MkDocs files are removed there
  and `templates/graphics/mkdocs.yml` is deleted here.
- CI needs Node 22 and Chromium for Playwright; runners are pinned to ubuntu-24.04 because
  Playwright does not support 26.04 yet.
- The docs site is a Next app, heavier than MkDocs; builds take about a minute.
