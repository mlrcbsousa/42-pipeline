import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockHosts } from "./mock";

const SEEDS = (JSON.parse(readFileSync(new URL("../dist/seeds.json", import.meta.url), "utf8")) as unknown[]).length;

// GitHub without a token allows 60 calls an hour. When it says no, sites that
// answer still count as up, the board says when the limit resets, and it stops
// calling GitHub until then.
test("rate-limited GitHub: sites still count as up, banner shows the reset", async ({ page }) => {
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().startsWith("https://api.github.com/")) calls++;
  });
  await page.addInitScript(() => localStorage.setItem("board.view", "full"));
  await mockHosts(page, { githubLimited: true });
  await page.goto("./");

  const banner = page.locator("#limit");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("GitHub allows 60 lookups an hour without a token");
  await expect(banner).toContainText(/until \d{1,2}:\d{2}/);

  const cub = page.locator(".repo", { has: page.getByRole("heading", { name: "cub3D", exact: true }) });
  await expect(cub.locator(".site")).toContainText("up");
  await expect(cub).toContainText("CI and PRs paused");
  await expect(page.locator(".repo .error")).toHaveCount(0);

  // minishell's site 404s, so it is the only one down; everything else is up.
  await expect(page.locator("#summary")).toContainText(`${SEEDS - 1} up`);
  await expect(page.locator("#summary")).toContainText("1 down");
  await expect(page.locator("#attention-count")).toHaveText("1");

  // After the first refusal the board stops asking GitHub until the reset.
  await page.getByRole("button", { name: "Refresh all" }).click();
  await expect(page.locator("#updated")).toContainText("Updated");
  expect(calls).toBeLessThanOrEqual(4); // the first wave of 4 parallel workers, at most

  await banner.getByRole("button", { name: "Add a token" }).click();
  await expect(page.getByRole("heading", { name: /Tokens/ })).toBeVisible();
});
