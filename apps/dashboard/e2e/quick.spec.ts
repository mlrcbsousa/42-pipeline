import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockHosts } from "./mock";

const SEEDS = JSON.parse(readFileSync(new URL("../dist/seeds.json", import.meta.url), "utf8")) as { name?: string; path: string; demoUrl?: string; docsUrl?: string }[];
const row = (page: import("@playwright/test").Page, name: string) => page.locator(".repo", { has: page.getByRole("heading", { name, exact: true }) });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("board.tokens.v1")) localStorage.setItem("board.tokens.v1", JSON.stringify({ "https://github.com": "ghp_test" }));
  });
  await mockHosts(page);
});

test("docs and demo icon buttons on compact and expanded rows @mobile", async ({ page }) => {
  await page.goto("./");
  const cub = SEEDS.find((s) => s.path.endsWith("/cub3d"))!;
  const r = row(page, "cub3D");
  await expect(r.getByRole("link", { name: "Docs", exact: true })).toHaveAttribute("href", cub.docsUrl!);
  await expect(r.getByRole("link", { name: "Demo", exact: true })).toHaveAttribute("href", cub.demoUrl!);
  await r.locator(".line").click();
  await expect(r.locator(".change")).toHaveCount(2);
  await expect(r.getByRole("link", { name: "Docs", exact: true })).toHaveAttribute("href", cub.docsUrl!);
  await expect(r.getByRole("link", { name: "Demo", exact: true })).toHaveAttribute("href", cub.demoUrl!);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("status circles: one per repo, worst state wins, tap opens the repo @mobile", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#dots .dotbtn")).toHaveCount(SEEDS.length);
  // minishell's site is down, so its circle is a failure.
  await expect(page.locator("#dots").getByRole("button", { name: /^minishell: down/ }).locator(".ci-failure")).toHaveCount(1);
  await expect(page.locator("#dots").getByRole("button", { name: /^cub3D: live = head, CI success/ }).locator(".ci-success")).toHaveCount(1);
  await page.locator("#dots").getByRole("button", { name: /^cub3D: / }).click();
  await expect(row(page, "cub3D").locator(".change")).toHaveCount(2);
  await expect(row(page, "cub3D")).toBeInViewport();
});
