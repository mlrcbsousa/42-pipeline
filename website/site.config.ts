// Per-repo settings. Everything else in website/ is the shared template from
// templates/docs-fumadocs; keep repo-specific values here.
// This repo's product is the demo board at the site root, so the docs live at /docs/.
export const site = {
  name: "Project pipeline",
  repo: "mlrcbsousa/42-pipeline",
  branch: "main",
  path: "pipeline",
  description: "Prompts, templates and checks that take an old project repo to a documented, tested, hosted product, and learn from every run.",
  basePath: process.env.DOCS_BASE_PATH ?? "/42-pipeline/docs",
  demo: { text: "board", url: "https://mlrcbsousa.github.io/42-pipeline/" } as boolean | { text: string; url: string },
  portfolio: "https://manuel.software",
  url: process.env.SITE_URL ?? "https://mlrcbsousa.github.io/42-pipeline/docs",
  ogImage: "assets/og.jpg",
  ogAlt: "Project pipeline: from old repo to hosted, tested product",
};
