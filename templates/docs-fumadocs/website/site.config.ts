// Per-repo settings. Everything else in website/ is the shared template from
// docs template (templates/docs-fumadocs in the pipeline repo); keep repo-specific values here.
export const site = {
  name: "__NAME__",
  repo: "mlrcbsousa/__REPO__",
  branch: "main",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "__REPO__",
  description: "One sentence on what the project does (no school names, ADR 0011).",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "/__REPO__",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs);
  // or { text, url } when the demo is hosted elsewhere; false for none
  demo: true as boolean | { text: string; url: string },
  portfolio: "https://manuel.software/projects/__REPO__",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://mlrcbsousa.github.io/__REPO__",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "__NAME__: the headline of the preview card",
};
