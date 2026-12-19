// Build the board into dist/: one index.html with the app inlined, the repos
// from the pipeline registry as defaults, icons, the link-preview card and
// version.json (the board tracks itself like every other site).
//   SITE_URL=https://example.org/board node build.mjs
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parse } from "yaml";

const SITE_URL = (process.env.SITE_URL ?? "https://mlrcbsousa.github.io/42-pipeline").replace(/\/$/, "");
const REGISTRY = process.env.REGISTRY ?? "../../context/project-registry.yaml";

// Default repos: every registry project with a hosted demo or docs site.
const { projects } = parse(readFileSync(REGISTRY, "utf8"));
// A project the pipeline has run on must say where it is hosted, or it is missing
// from the board. Runs set these in Step 4 of orchestrator.md.
const PIPED = ["done", "docs-done", "blog-done", "extended", "complete"];
const missing = projects.filter((p) => p.repo && (PIPED.includes(p.status) || p.web_demo) && !(p.demo_url || p.docs_url));
if (missing.length)
  throw new Error(`registry: ${missing.map((p) => p.slug).join(", ")} ran through the pipeline but have no demo_url or docs_url (orchestrator.md Step 4)`);
const noDemo = projects.filter((p) => p.web_demo && !p.demo_url);
if (noDemo.length) throw new Error(`registry: ${noDemo.map((p) => p.slug).join(", ")} have web_demo but no demo_url`);

const seeds = projects
  .filter((p) => p.repo && (p.demo_url || p.docs_url) && !["skip", "archive", "archived"].includes(p.status))
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
  .map((p) => ({
    provider: "github",
    origin: "https://github.com",
    path: String(p.repo).split(/\s/)[0],
    name: p.name ?? p.slug,
    demoUrl: p.demo_url ?? p.docs_url,
    docsUrl: p.docs_url,
  }));
// The board itself.
seeds.push({ provider: "github", origin: "https://github.com", path: "mlrcbsousa/42-pipeline", name: "demo board", demoUrl: `${SITE_URL}/` });

// Product updates feed (context/updates.yaml): validated here so a bad entry fails the build.
const UPDATES = process.env.UPDATES ?? "../../context/updates.yaml";
const KINDS = ["standard", "extend", "fix", "library", "pipeline", "housekeeping"];
const updates = parse(readFileSync(UPDATES, "utf8")).updates ?? [];
const seen = new Set();
for (const u of updates) {
  const where = `updates.yaml entry ${u.id ?? "(no id)"}`;
  for (const k of ["id", "date", "title", "summary", "kind"]) if (!u[k]) throw new Error(`${where}: missing ${k}`);
  if (seen.has(u.id)) throw new Error(`${where}: duplicate id`);
  seen.add(u.id);
  if (!KINDS.includes(u.kind)) throw new Error(`${where}: kind must be one of ${KINDS.join(", ")}`);
  u.date = new Date(u.date).toISOString();
  if (u.date === "Invalid Date") throw new Error(`${where}: bad date`);
  for (const k of ["repos", "shipped", "proposed", "learnings", "prs"]) {
    u[k] ??= [];
    if (!Array.isArray(u[k])) throw new Error(`${where}: ${k} must be a list`);
    u[k] = u[k].map(String);
  }
  for (const pr of u.prs) if (!/^[\w.-]+#\d+( \(open\))?$/.test(pr)) throw new Error(`${where}: pr "${pr}" must look like repo#12`);
}
updates.sort((a, b) => b.date.localeCompare(a.date));

const git = (...a) => {
  try {
    return execFileSync("git", a, { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
};
const sha = process.env.GITHUB_SHA ?? git("rev-parse", "HEAD") ?? "dev";
const version = git("describe", "--tags", "--always", "--dirty") || sha.slice(0, 7);
const stamp = { version, sha, built: new Date().toISOString() };

const out = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  write: false,
  define: { __SEEDS__: JSON.stringify(seeds), __UPDATES__: JSON.stringify(updates), __OWNER__: JSON.stringify("mlrcbsousa") },
});
const js = out.outputFiles[0].text.replaceAll("</script", "<\\/script");

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
cpSync("public", "dist", { recursive: true });
cpSync("assets/og.jpg", "dist/og.jpg");
const html = readFileSync("index.template.html", "utf8")
  .replaceAll("__SITE_URL__", SITE_URL)
  .replaceAll("__VERSION__", version)
  .replaceAll("__SHA__", sha)
  .replace("/*__APP__*/", () => js);
writeFileSync("dist/index.html", html);
writeFileSync("dist/seeds.json", JSON.stringify(seeds, null, 2) + "\n");
writeFileSync("dist/version.json", JSON.stringify(stamp, null, 2) + "\n");
writeFileSync(
  "dist/manifest.webmanifest",
  JSON.stringify({ name: "Demo board", short_name: "Board", start_url: "./", display: "standalone", background_color: "#f4f4f1", theme_color: "#0a0a0b",
    icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }, { src: "icon-512.png", sizes: "512x512", type: "image/png" }] }, null, 2) + "\n",
);
// Atom feed of the updates, for feed readers and link previews of the feed itself.
const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const li = (h, xs) => (xs.length ? `<h3>${h}</h3><ul>${xs.map((s) => `<li>${x(s)}</li>`).join("")}</ul>` : "");
writeFileSync(
  "dist/updates.xml",
  `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>Demo board updates</title>
<id>${SITE_URL}/updates.xml</id>
<link rel="self" href="${SITE_URL}/updates.xml"/>
<link href="${SITE_URL}/#updates"/>
<updated>${updates[0]?.date ?? stamp.built}</updated>
<author><name>Manuel Sousa</name></author>
${updates
  .map(
    (u) => `<entry>
<title>${x(u.title)}</title>
<id>${SITE_URL}/#u-${x(u.id)}</id>
<link href="${SITE_URL}/#u-${x(u.id)}"/>
<updated>${u.date}</updated>
<summary>${x(u.summary)}</summary>
<content type="html">${x(`<p>${x(u.summary)}</p>${li("Shipped", u.shipped)}${li("Next", u.proposed)}${li("Learned", u.learnings)}`)}</content>
</entry>`,
  )
  .join("\n")}
</feed>
`,
);
console.log("dist/index.html", version, html.length, "bytes;", seeds.length, "default repos;", updates.length, "updates");
