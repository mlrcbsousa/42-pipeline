import { expect, test } from "@playwright/test";

// The pipeline's own docs, at /docs/ next to the board.
const pages = ["", "loop/", "standard/", "tasks/", "board/", "templates/", "decisions/", "development/"];

for (const path of pages)
  test(`/docs/${path} renders with working images @mobile`, async ({ page }) => {
    const res = await page.goto(`docs/${path}`);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    const broken = await page.locator("article img, .ms-hero img").evaluateAll((imgs) =>
      (imgs as HTMLImageElement[]).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
    expect(broken).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

test("docs home links to the board, and the board's site serves it", async ({ page }) => {
  await page.goto("docs/");
  await expect(page.getByRole("link", { name: "Open the board" })).toHaveAttribute("href", "https://mlrcbsousa.github.io/42-pipeline/");
  await expect(page.getByRole("link", { name: "board", exact: true }).first()).toHaveAttribute("href", "https://mlrcbsousa.github.io/42-pipeline/");
});

test("task and decision tables list every file", async ({ page }) => {
  await page.goto("docs/tasks/");
  await expect(page.locator("article table tbody tr")).toHaveCount(10);
  await page.goto("docs/decisions/");
  expect(await page.locator("article table tbody tr").count()).toBeGreaterThanOrEqual(13);
});

test("docs pages carry no school name in titles or previews", async ({ page }) => {
  for (const path of pages) {
    await page.goto(`docs/${path}`);
    const text = await page.evaluate(() =>
      [document.title, ...[...document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"], meta[name="description"]')].map((m) => m.getAttribute("content") ?? "")]
        .filter((s) => !/^https?:/.test(s)).join(" "));
    expect(text, path).not.toMatch(/\b42\b|école|ecole/i);
  }
});
