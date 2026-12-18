# 0002. Docs sites use VitePress (Vue 3, Bun, TypeScript)

- Status: Superseded by [0010](0010-fumadocs-docs-sites.md) (originally superseded the MkDocs Material choice in `templates/graphics/mkdocs.yml`)
- Date: 2026-12-18
- Deciders: Manuel

## Context

cub3d and fract-ol shipped MkDocs Material sites. Manuel works in TypeScript and his portfolio
(manuel.software) is Vue, so a Python docs toolchain is the odd one out.

## Decision

Every project docs site is VitePress, "maxed out": latest VitePress on Vue 3, Bun as package
manager and runner, TypeScript config and theme, one shared theme maintained here under
`templates/docs-vitepress/` and a reusable Pages workflow. Project repos hold only markdown in
`docs/` plus a small `docs/.vitepress/config.ts` that extends the shared one. Web demos stay at
`/demo/` in the same Pages artifact.

## Consequences

- cub3d and fract-ol migrate from MkDocs once the template lands (owned by the thread working on
  those repos).
- `mkdocs.yml` stays in `templates/graphics/` until both have migrated, then is removed.
- CI needs `oven-sh/setup-bun`; pin versions with `bun.lock`.
