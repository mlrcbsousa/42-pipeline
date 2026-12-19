import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockHosts } from "./mock";

const SEEDS = (JSON.parse(readFileSync(new URL("../dist/seeds.json", import.meta.url), "utf8")) as unknown[]).length;
const row = (page: import("@playwright/test").Page, name: string) => page.locator(".repo", { has: page.getByRole("heading", { name, exact: true }) });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("board.tokens.v1")) localStorage.setItem("board.tokens.v1", JSON.stringify({ "https://github.com": "ghp_test" }));
  });
  await mockHosts(page);
});

test("compact is the default: one line per repo with state, CI and PR count @mobile", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Compact" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".repo.compact")).toHaveCount(SEEDS);
  const cub = row(page, "cub3D");
  await expect(cub.locator(".line .site")).toHaveText("live = head");
  await expect(cub.locator(".line .prs")).toHaveText("2 PRs");
  await expect(cub.locator(".change")).toHaveCount(0);
  // every row is one line
  const heights = await page.locator(".repo.compact .line").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  for (const h of heights) expect(h).toBeLessThan(60);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("tapping a row expands it, and it stays open after a reload", async ({ page }) => {
  await page.goto("./");
  const cub = row(page, "cub3D");
  await expect(cub.locator(".line .prs")).toHaveText("2 PRs");
  await cub.locator(".line").click();
  await expect(cub.locator(".change")).toHaveCount(2);
  await page.reload();
  await expect(row(page, "cub3D").locator(".change")).toHaveCount(2);
  await expect(row(page, "fract-ol").locator(".change")).toHaveCount(0);
  await row(page, "cub3D").getByRole("button", { name: "Collapse cub3D" }).click();
  await expect(row(page, "cub3D").locator(".change")).toHaveCount(0);
});

test("the Full toggle and ?view= param switch layouts and are remembered", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Full" }).click();
  await expect(page.locator(".repo.compact")).toHaveCount(0);
  await expect(row(page, "cub3D").locator(".change")).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole("button", { name: "Full" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("./?view=compact");
  await expect(page.locator(".repo.compact")).toHaveCount(SEEDS);
  await page.goto("./");
  await expect(page.locator(".repo.compact")).toHaveCount(SEEDS);
});
