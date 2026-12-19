// Fake GitHub, GitLab and Forgejo APIs plus demo sites, so the board can be
// tested offline. `NOW` is fixed so ages ("2h") are stable.
import type { Page, Route } from "@playwright/test";

export const NOW = Date.parse("2026-12-18T23:00:00Z");
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();
const sha = (s: string) => s.padEnd(40, "0");

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });

// GitHub repos with a scripted state: head SHA, what the site serves, PRs.
// Any other repo (a new registry entry) is served as healthy by `entry()`,
// so adding a project to the registry needs no change here.
export const GH: Record<string, { head: string; live: string | null; fail?: boolean; pulls?: { n: number; title: string; draft?: boolean; review?: string; ci?: string[]; min: number; comments?: number; user?: string }[] }> = {
  "mlrcbsousa/cub3d": {
    head: "c0b3d01",
    live: "c0b3d01",
    pulls: [
      { n: 31, title: "feat(demo): orb race leaderboard", review: "APPROVED", ci: ["success", "success", "success"], min: 120, comments: 2 },
      { n: 30, title: "chore: bump minilibx image", draft: true, ci: ["success", "in_progress"], min: 7 },
    ],
  },
  "mlrcbsousa/fract-ol": { head: "f4ac7a1", live: "0ldf4c7", pulls: [{ n: 9, title: "fix(web): Julia follow on touch", ci: ["success", "failure"], min: 47, comments: 4, user: "teammate" }] },
  "mlrcbsousa/minishell": { head: "5he11aa", live: null, pulls: [{ n: 51, title: '<img src=x onerror="document.title=1"> escape me', min: 3000 }] },
  "mlrcbsousa/libft": { head: "11bf700", live: "11bf700" },
  "mlrcbsousa/push_swap": { head: "9a5b0c1", live: "9a5b0c1", fail: true },
  "mlrcbsousa/ft_printf": { head: "7f0f7f0", live: "7f0f7f0" },
  "mlrcbsousa/minitalk": { head: "5160a1c", live: "5160a1c" },
  "mlrcbsousa/42-pipeline": { head: "b0a4d00", live: "b0a4d00" },
};

type Entry = (typeof GH)[string];
const healthy = (name: string): Entry => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const head = h.toString(16).padStart(7, "0").slice(0, 7);
  return { head, live: head };
};
const entry = (repo: string): Entry | undefined => (repo.startsWith("mlrcbsousa/") ? (GH[repo] ?? healthy(repo)) : undefined);

export async function mockHosts(page: Page, opts: { gitlab?: boolean; forgejo?: boolean; githubLimited?: boolean } = {}) {
  await page.clock.setFixedTime(NOW);

  await page.route("https://api.github.com/**", (route) => {
    const authz = route.request().headers()["authorization"];
    const u0 = new URL(route.request().url());
    // A token gets its own 5,000/hour bucket: only token-less calls hit the limit.
    if (u0.pathname === "/user")
      return authz === "Bearer ghp_bad" ? json(route, { message: "Bad credentials" }, 401) : authz ? json(route, { login: "mlrcbsousa" }) : json(route, { message: "Requires authentication" }, 401);
    if (u0.pathname === "/rate_limit")
      return json(route, { resources: { core: authz ? { limit: 5000, remaining: 4987, reset: Math.floor((NOW + 50 * 60_000) / 1000) } : { limit: 60, remaining: 0, reset: Math.floor((NOW + 45 * 60_000) / 1000) } } });
    if (opts.githubLimited && !authz)
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin": "*",
          "access-control-expose-headers": "x-ratelimit-limit, x-ratelimit-remaining, x-ratelimit-reset",
          "x-ratelimit-limit": "60",
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor((NOW + 45 * 60_000) / 1000)),
        },
        body: JSON.stringify({ message: "API rate limit exceeded" }),
      });
    const u = new URL(route.request().url());
    const m = u.pathname.match(/^\/repos\/([^/]+\/[^/]+)(\/.*)?$/);
    const repo = m ? entry(m[1]) : undefined;
    if (!repo) return json(route, { message: "Not Found" }, 404);
    const rest = m![2] ?? "";
    if (!rest) return json(route, { default_branch: "main", private: false, html_url: `https://github.com/${m![1]}` });
    if (rest.startsWith("/branches/")) return json(route, { commit: { sha: sha(repo.head) } });
    if (rest === "/pulls")
      return json(route, (repo.pulls ?? []).map((p) => ({ number: p.n, title: p.title, html_url: `https://github.com/${m![1]}/pull/${p.n}`, draft: !!p.draft, updated_at: ago(p.min), user: { login: p.user ?? "mlrcbsousa" }, head: { sha: sha(`pr${p.n}`) } })));
    if (rest === "/issues") return json(route, (repo.pulls ?? []).map((p) => ({ number: p.n, comments: p.comments ?? 0, pull_request: {} })));
    const runs = rest.match(/^\/commits\/(\w+)\/check-runs$/);
    if (runs) {
      const pr = repo.pulls?.find((p) => sha(`pr${p.n}`) === runs[1]);
      const states = pr ? (pr.ci ?? []) : repo.fail ? ["success", "failure"] : ["success", "success"];
      return json(route, { check_runs: states.map((s, i) => ({ name: `job${i}`, status: s === "in_progress" ? "in_progress" : "completed", conclusion: s === "in_progress" ? null : s })) });
    }
    const rev = rest.match(/^\/pulls\/(\d+)\/reviews$/);
    if (rev) {
      const pr = repo.pulls?.find((p) => p.n === Number(rev[1]));
      return json(route, pr?.review ? [{ state: pr.review, user: { login: "reviewer" } }] : []);
    }
    if (rest === "/deployments") return json(route, repo.live ? [{ id: 1, sha: sha(repo.live) }] : []);
    if (rest.startsWith("/deployments/")) return json(route, [{ state: "success", environment_url: "https://mlrcbsousa.github.io/" }]);
    return json(route, { message: "Not Found" }, 404);
  });

  await page.route("https://mlrcbsousa.github.io/**/version.json", (route) => {
    const u = new URL(route.request().url());
    const name = u.pathname.split("/")[1];
    const e = entry(`mlrcbsousa/${name}`);
    if (!e?.live) return route.fulfill({ status: 404, body: "not found" });
    return json(route, { version: `v1.2.0-3-g${e.live}`, sha: sha(e.live), built: ago(90) });
  });

  if (opts.gitlab)
    await page.route("https://gitlab.example.com/**", (route) => {
      const u = new URL(route.request().url());
      const auth = route.request().headers()["private-token"];
      const p = u.pathname.replace("/api/v4/projects/team%2Fapps%2Fboard", "");
      if (u.pathname === "/api/v4/version") return json(route, { message: "401 Unauthorized" }, 401);
      if (!u.pathname.startsWith("/api/v4/projects/team%2Fapps%2Fboard")) return json(route, {}, 404);
      if (auth !== "glpat-secret") return json(route, { message: "404 Project Not Found" }, 404);
      if (p === "") return json(route, { default_branch: "main", visibility: "private", web_url: "https://gitlab.example.com/team/apps/board" });
      if (p.startsWith("/repository/branches/")) return json(route, { commit: { id: sha("91ab") } });
      if (p === "/merge_requests")
        return json(route, [{ iid: 1015, title: "fix(tests): cap local Playwright workers at 4", web_url: "https://gitlab.example.com/team/apps/board/-/merge_requests/1015", draft: false, updated_at: ago(7), author: { username: "taavi" }, user_notes_count: 0, sha: sha("mr") }]);
      if (p === "/pipelines") return json(route, [{ id: 7, status: "success" }]);
      if (p.endsWith("/pipelines")) return json(route, [{ id: 8, status: "running" }]);
      if (p.endsWith("/approvals")) return json(route, { approved: false, approved_by: [] });
      const jobs = p.match(/^\/pipelines\/(\d+)\/jobs$/);
      if (jobs) return json(route, jobs[1] === "7" ? [{ status: "success" }, { status: "success" }] : [{ status: "success" }, { status: "running" }, { status: "failed" }]);
      return json(route, {}, 404);
    });

  if (opts.forgejo)
    await page.route("https://git.example.com/**", (route) => {
      const u = new URL(route.request().url());
      const p = u.pathname.replace("/api/v1/repos/me/forge-demo", "");
      if (u.pathname === "/api/v1/version") return json(route, { version: "11.0.0+gitea-1.22.0" });
      if (p === "") return json(route, { default_branch: "main", private: true, html_url: "https://git.example.com/me/forge-demo" });
      if (p.startsWith("/branches/")) return json(route, { commit: { id: sha("f0f0") } });
      if (p === "/pulls")
        return json(route, [{ number: 3, title: "feat: self-hosted demo", html_url: "https://git.example.com/me/forge-demo/pulls/3", draft: false, updated_at: ago(180), user: { login: "mlrcbsousa" }, head: { sha: sha("fp3") }, comments: 1 }]);
      if (p.startsWith("/commits/")) return json(route, { state: "success", statuses: [{ status: "success" }, { status: "success" }] });
      if (p === "/pulls/3/reviews") return json(route, [{ state: "APPROVED", user: { login: "reviewer" } }]);
      return json(route, {}, 404);
    });

  // Self-hosted demo site for the added repos.
  await page.route("https://demo.example.com/**", (route) =>
    route.request().url().endsWith("version.json") ? json(route, { version: "0.3.0", sha: sha("f0f0"), built: ago(30) }) : route.fulfill({ status: 404 }),
  );
}
