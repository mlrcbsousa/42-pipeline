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
  define: { __SEEDS__: JSON.stringify(seeds) },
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
writeFileSync("dist/version.json", JSON.stringify(stamp, null, 2) + "\n");
writeFileSync(
  "dist/manifest.webmanifest",
  JSON.stringify({ name: "Demo board", short_name: "Board", start_url: "./", display: "standalone", background_color: "#f4f4f1", theme_color: "#0a0a0b",
    icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }, { src: "icon-512.png", sizes: "512x512", type: "image/png" }] }, null, 2) + "\n",
);
console.log("dist/index.html", version, html.length, "bytes;", seeds.length, "default repos");
