# Docs site template: Fumadocs + manuel.software design system

Every project's docs site (ADR 0010). It's a [Fumadocs](https://fumadocs.dev) (Next.js, shadcn-style UI) static
export themed with the manuel.software Design System: its tokens, Host Grotesk and JetBrains Mono, one cobalt
accent, hairlines instead of cards, and the `~/>` mark. It ships link previews (Open Graph and Twitter cards with
1200×630 images) and Playwright tests.

Reference implementations: `mlrcbsousa/cub3d` and `mlrcbsousa/fract-ol` (`website/`, `docs/`, `web/`).

## Layout in a project repo

```
docs/              pages as .mdx (index.mdx is the home), meta.json (page order), assets/ (images, og.jpg)
website/           this template's website/ (Next app); repo-specific values only in site.config.ts
web/               browser demo, if any, plus the shared Playwright suite and preview-card script
  e2e/             docs.spec.ts, meta.spec.ts, mobile.spec.ts (+ demo.spec.ts per project)
  scripts/og.mjs   renders docs/assets/og.jpg and og-demo.jpg from og.cards.json
.github/workflows/pages.yml
```

If the repo has no browser demo, create `web/` with just `package.json` (`@playwright/test`,
`@types/node`, `typescript`), the e2e suite, `playwright.config.ts` and the og script. Drop `demo/`
from the page lists in `meta.spec.ts`, and set `demo: false` in `site.config.ts`.

## Apply

1. Copy `website/` into the repo. Replace `__NAME__` (display name) and `__REPO__` (GitHub repo and Pages
   path) in `website/site.config.ts` and `website/next.config.mjs`. Write the description without any school
   name (ADR 0011).
2. Convert old MkDocs pages: `python3 mkdocs2mdx.py docs/*.md`, then `git rm` the `.md` files, `mkdocs.yml`
   and `docs/requirements.txt`. The script converts tabs, admonitions, `++key++`, attribute lists and
   `.md-button` links. Write `docs/index.mdx` by hand with `<Hero>`, `<Spec>`, `<Tabs>` and `<Cards>`, as in
   cub3d. Copy `meta.example.json` to `docs/meta.json`. Give every page a `description:` in its front matter:
   it becomes the link-preview text.
3. Copy `web/e2e/*.spec.ts`, `web/playwright.config.ts`, `web/scripts/` and `web/og.cards.json`, replacing
   `__REPO__` and `__NAME__`. Edit the cards' titles and pictures, then run
   `cd web && npm run og` (add `"og": "node scripts/og.mjs"` to `web/package.json`).
4. Demo page (`web/index.template.html`): add the Open Graph and Twitter tags with `__SITE_URL__`
   placeholders, as in cub3d's template. `web/build.mjs` replaces them from `SITE_URL` and copies
   `docs/assets/og-demo.jpg` to `dist/og.jpg`.
5. Makefile:

   ```make
   web:
   	cd web && npm ci && npm run build
   docs:		web
   	cd website && npm ci && npm run build
   	rm -rf site && cp -r website/out site
   docs-serve:	web
   	cd website && npm ci && npm run dev
   e2e:		docs
   	cd web && npx playwright test
   ```

   `fclean` also removes `site web/dist website/out website/.next`. Add `.serve/` to `.gitignore`.
6. Copy `workflows/pages.yml` to `.github/workflows/pages.yml`. On every PR it builds, then runs Playwright
   against `site/`, served under the Pages base path. On `main` it deploys, then runs Playwright against the
   live URL, with `EXPECT_SHA` checking that the demo serves the deployed commit.
7. Check `make docs && make e2e` locally, then take light, dark and 390px screenshots and look at them.

## Rules the template encodes

- **Base path is configurable.** It comes from `DOCS_BASE_PATH`, defaulting to `/<repo>`, and the public URL
  from `SITE_URL`. Repos get renamed (ADR 0011), so never hard-code them elsewhere.
- **Plain links outside the app.** Links to `demo/` or `assets/` are plain anchors with the base path
  (`components/mdx.tsx`). Client-side `<Link>`s to them would 404 in the Next router.
- **Absolute preview URLs.** `og:image` and `og:url` are absolute. The image is 1200×630 JPEG, under 600 KB,
  because WhatsApp drops large images. `meta.spec.ts` enforces all of this.
- **Mermaid.** Diagrams render on the client after `document.fonts.ready`, using the body font, or labels
  overlap.
- **No school names** in titles, descriptions, cards or the spec row (ADR 0011).
- **Pages settings.** Pages must be set to Source: GitHub Actions by the owner. The workflow adds `.nojekyll`
  through `public/`.
