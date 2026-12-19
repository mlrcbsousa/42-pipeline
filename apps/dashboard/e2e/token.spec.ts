import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockHosts } from "./mock";

const SEEDS = (JSON.parse(readFileSync(new URL("../dist/seeds.json", import.meta.url), "utf8")) as unknown[]).length;
const row = (page: import("@playwright/test").Page, name: string) => page.locator(".repo", { has: page.getByRole("heading", { name, exact: true }) });

// Rate limited without a token, then a token is saved in the same tab: the
// limit belongs to the token-less bucket, so the board calls GitHub again at
// once, the banner goes, and the header says whose token is in use.
test("saving a token lifts the rate limit right away and shows who it belongs to @mobile", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("board.view", "full"));
  await mockHosts(page, { githubLimited: true });
  await page.goto("./");
  await expect(page.locator("#limit")).toBeVisible();
  await expect(page.locator("#auth")).toContainText("GitHub: no token · 0/60 left");

  await page.locator("#limit").getByRole("button", { name: "Add a token" }).click();
  await page.getByLabel("Token for github.com").fill("ghp_test");
  await page.getByRole("button", { name: "Save tokens" }).click();
  await expect(page.locator("#settings")).toContainText("GitHub: token of mlrcbsousa");
  await page.locator("#settings").getByRole("button", { name: "Close" }).click();

  await expect(page.locator("#limit")).toBeHidden();
  await expect(page.locator("#auth")).toContainText(/GitHub: token of mlrcbsousa · 4,9\d\d\/5,000 left/);
  await expect(row(page, "cub3D").locator(".change")).toHaveCount(2);
  await expect(page.locator("#summary")).not.toContainText(" up"); // real live/behind states again, not "up"
});

test("a rejected token is called out in the header", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("board.tokens.v1", JSON.stringify({ "https://github.com": "ghp_bad" })));
  await mockHosts(page);
  await page.goto("./");
  await expect(page.locator("#auth .tone-bad")).toContainText("token rejected (401)");
});

test("expand all, collapse all and the filter (also ?q= and /)", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("board.tokens.v1")) localStorage.setItem("board.tokens.v1", JSON.stringify({ "https://github.com": "ghp_test" }));
  });
  await mockHosts(page);
  await page.goto("./");
  await expect(page.locator(".repo.compact")).toHaveCount(SEEDS);

  await page.getByRole("button", { name: "Expand all" }).click();
  await expect(page.locator(".repo.compact")).toHaveCount(0);
  await expect(row(page, "cub3D").locator(".change")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".repo.compact")).toHaveCount(0);
  await page.getByRole("button", { name: "Collapse all" }).click();
  await expect(page.locator(".repo.compact")).toHaveCount(SEEDS);

  await page.keyboard.press("/");
  await expect(page.getByLabel("Filter repos")).toBeFocused();
  await page.keyboard.type("cub");
  await expect(page.locator(".repo:visible")).toHaveCount(1);
  await expect(page).toHaveURL(/\?q=cub/);
  // Expand all only touches what the filter shows.
  await page.getByRole("button", { name: "Expand all" }).click();
  await page.getByLabel("Filter repos").press("Escape");
  await expect(page.locator(".repo:visible")).toHaveCount(SEEDS);
  await expect(page.locator(".repo.compact")).toHaveCount(SEEDS - 1);

  await page.goto("./?q=nothing-like-this");
  await expect(page.locator(".repo:visible")).toHaveCount(0);
  await expect(page.getByText("No repos match this filter.")).toBeVisible();
});
