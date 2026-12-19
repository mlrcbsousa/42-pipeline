import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockHosts } from "./mock";

// Default repos as built from the registry (dist/seeds.json), so a new registry entry needs no test change.
const SEEDS = (JSON.parse(readFileSync(new URL("../dist/seeds.json", import.meta.url), "utf8")) as unknown[]).length;

const repo = (page: import("@playwright/test").Page, name: string) => page.locator(".repo", { has: page.getByRole("heading", { name, exact: true }) });

test.beforeEach(async ({ page }) => {
  // With a GitHub token the board loads everything (reviews, comments, deploys); limit.spec.ts covers no token.
  await page.addInitScript(() => {
    if (!localStorage.getItem("board.tokens.v1")) localStorage.setItem("board.tokens.v1", JSON.stringify({ "https://github.com": "ghp_test" }));
    if (!localStorage.getItem("board.view")) localStorage.setItem("board.view", "full"); // compact.spec.ts covers the default
  });
  await mockHosts(page, { gitlab: true, forgejo: true });
});

test("shows every default site with its live state, CI and open PRs", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1, name: "Demo board" })).toBeVisible();

  await expect(repo(page, "cub3D").locator(".site")).toContainText("live = head");
  await expect(repo(page, "cub3D").locator(".site")).toContainText("v1.2.0-3-gc0b3d01");
  await expect(repo(page, "fract-ol").locator(".site")).toContainText("behind");
  await expect(repo(page, "minishell").locator(".site")).toContainText("down");
  await expect(repo(page, "push_swap").locator(".pill .ci-failure")).toHaveCount(1);

  const cub = repo(page, "cub3D");
  await expect(cub.locator(".change")).toHaveCount(2);
  await expect(cub.locator(".change").first()).toContainText("#31");
  await expect(cub.locator(".change").first().locator(".review")).toHaveText("approved");
  await expect(cub.locator(".change").first().locator(".comments")).toHaveText("2");
  await expect(cub.locator(".change").nth(1).locator(".review")).toHaveText("draft");
  await expect(cub.locator(".change").nth(1).locator(".ci-pending")).toHaveCount(1);
  await expect(repo(page, "fract-ol").locator(".change .review")).toHaveText("needs-review");
  await expect(repo(page, "fract-ol").locator(".change .author")).toHaveText("teammate");
  await expect(repo(page, "fract-ol").locator(".change .age")).toHaveText("47m");

  await expect(page.locator("#summary")).toContainText(`${SEEDS} repos`);
  await expect(page.locator("#summary")).toContainText("1 down");
  await expect(page.locator("#summary")).toContainText("4 open PRs");
});

test("API text is escaped, never run as HTML", async ({ page }) => {
  await page.goto("./");
  const title = repo(page, "minishell").locator(".change .title");
  await expect(title).toHaveText('<img src=x onerror="document.title=1"> escape me');
  await expect(repo(page, "minishell").locator("img")).toHaveCount(0);
  expect(await page.title()).toContain("Demo board");
});

test("needs-attention filter keeps only behind, down or failing repos", async ({ page }) => {
  await page.goto("./");
  await expect(repo(page, "minishell").locator(".site")).toContainText("down");
  await expect(repo(page, "fract-ol").locator(".site")).toContainText("behind");
  await page.getByRole("button", { name: /Needs attention/ }).click();
  await expect(page.locator(".repo:visible h2")).toHaveText(["push_swap", "fract-ol", "minishell"]);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.locator(".repo:visible")).toHaveCount(SEEDS);
});

test("adds a private repo on a self-hosted GitLab with a token", async ({ page }) => {
  const leaks: string[] = [];
  page.on("request", (r) => {
    if (r.headers()["private-token"] && !r.url().startsWith("https://gitlab.example.com/")) leaks.push(r.url());
  });
  await page.goto("./");
  await page.getByRole("button", { name: "+ Add repo" }).click();
  await page.getByLabel("Repo URL").fill("https://gitlab.example.com/team/apps/board/-/merge_requests");
  await page.getByLabel(/Access token/).fill("glpat-secret");
  await page.getByRole("button", { name: "Add and check" }).click();

  const gl = repo(page, "board");
  await expect(gl.locator(".id")).toContainText("GitLab · gitlab.example.com · private");
  await expect(gl.locator(".change")).toContainText("!1015");
  await expect(gl.locator(".change .review")).toHaveText("needs-review");
  await expect(gl.locator(".change .checks .ci-failure")).toHaveCount(1);
  await expect(gl.locator(".change .ci-pending")).toHaveCount(1);
  await expect(gl.locator(".site")).toContainText("no site");
  expect(leaks).toEqual([]);

  // Survives a reload: repo and token live in this browser.
  await page.reload();
  await expect(repo(page, "board").locator(".change")).toContainText("!1015");
});

test("detects a Forgejo/Gitea server and tracks its demo site", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "+ Add repo" }).click();
  await page.getByLabel("Repo URL").fill("git.example.com/me/forge-demo.git");
  await page.getByLabel(/Demo site URL/).fill("https://demo.example.com/forge-demo");
  await page.getByRole("button", { name: "Add and check" }).click();

  const fg = repo(page, "forge-demo");
  await expect(fg.locator(".id")).toContainText("Forgejo · git.example.com · private");
  await expect(fg.locator(".site")).toContainText("live = head");
  await expect(fg.locator(".change")).toContainText("#3");
  await expect(fg.locator(".change .review")).toHaveText("approved");
  await expect(fg.getByRole("link", { name: "Demo", exact: true })).toHaveAttribute("href", "https://demo.example.com/forge-demo/");
});

test("deep link opens the add form filled in", async ({ page }) => {
  await page.goto("./?add=https://github.com/mlrcbsousa/harness&demo=https://example.org/h");
  await expect(page.getByLabel("Repo URL")).toHaveValue("https://github.com/mlrcbsousa/harness");
  await expect(page.getByLabel(/Demo site URL/)).toHaveValue("https://example.org/h/");
});

test("remove hides a default repo until restored; export leaves tokens out", async ({ page }) => {
  await page.goto("./");
  await repo(page, "libft").getByRole("button", { name: "Remove libft" }).click();
  await expect(page.locator(".repo")).toHaveCount(SEEDS - 1);
  await page.reload();
  await expect(page.locator(".repo")).toHaveCount(SEEDS - 1);

  await page.getByRole("button", { name: /Tokens/ }).click();
  await page.getByLabel("Token for github.com").fill("ghp_secret");
  await page.getByRole("button", { name: "Save tokens" }).click();
  await expect(page.getByLabel("Token for github.com")).toHaveAttribute("placeholder", "saved: ••••cret");
  await expect(page.locator("#config")).not.toHaveValue(/ghp_secret/);
  await page.getByRole("button", { name: "Restore default repos" }).click();
  await expect(page.locator(".repo")).toHaveCount(SEEDS);
});

test("import adds repos from another device's export", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Tokens/ }).click();
  await page.locator("#config").fill(JSON.stringify({ repos: [{ provider: "forgejo", origin: "https://git.example.com", path: "me/forge-demo" }] }));
  await page.getByRole("button", { name: "Import" }).click();
  await expect(page.locator("#settings-msg")).toHaveText("Imported 1 repos.");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(repo(page, "forge-demo").locator(".change")).toContainText("#3");
});

test("serves its own version.json", async ({ request }) => {
  const stamp = await (await request.get("version.json")).json();
  expect(stamp.sha).toMatch(/^[0-9a-f]{7,40}$/);
  if (process.env.EXPECT_SHA) expect(stamp.sha).toBe(process.env.EXPECT_SHA);
});
