import { expect, test } from "@playwright/test";
import { mockHosts } from "./mock";

// Phone checks (harness mobile rule): no sideways scroll, form fields at 16px+
// so iOS does not zoom on focus, rows stack into readable lines.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("board.view", "full")); // full rows; compact.spec.ts checks compact on phones
  await mockHosts(page);
});

test("board fits a phone without sideways scroll @mobile", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(".change").first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("add form fields are 16px or larger @mobile", async ({ page }, info) => {
  test.skip(info.project.name === "desktop", "phones only");
  await page.goto("./");
  await page.getByRole("button", { name: "+ Add repo" }).click();
  const small = await page.locator("dialog[open] input, dialog[open] select").evaluateAll((els) =>
    els.map((e) => [e.getAttribute("name"), parseFloat(getComputedStyle(e).fontSize)] as const).filter(([, px]) => px < 16));
  expect(small).toEqual([]);
});

test("PR titles wrap onto their own line on a phone @mobile", async ({ page }, info) => {
  test.skip(info.project.name === "desktop", "phones only");
  await page.goto("./");
  // Wait until every repo has loaded, so rows are not re-rendered while measured.
  await expect(page.locator("#summary")).toContainText("4 open PRs");
  await expect(page.locator(".repo[aria-busy]")).toHaveCount(0);
  const gaps = await page.locator(".change").evaluateAll((rows) =>
    rows.map((r) => r.querySelector(".title")!.getBoundingClientRect().top - r.querySelector(".num")!.getBoundingClientRect().top));
  expect(gaps.length).toBe(4);
  for (const g of gaps) expect(g).toBeGreaterThan(4);
});
