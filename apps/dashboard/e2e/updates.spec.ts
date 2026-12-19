import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { mockHosts } from "./mock";

// The feed must show exactly what context/updates.yaml says.
const data = parse(readFileSync(new URL("../../../context/updates.yaml", import.meta.url), "utf8")).updates as {
  id: string; title: string; kind: string; shipped: string[]; proposed: string[]; learnings: string[]; prs: string[];
}[];
const total = (k: "shipped" | "proposed" | "learnings") => data.reduce((a, u) => a + (u[k]?.length ?? 0), 0);

test.beforeEach(async ({ page }) => mockHosts(page));

test("updates tab lists every iteration, newest first, with totals", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Updates", exact: true }).click();
  await expect(page).toHaveURL(/#updates$/);
  await expect(page.locator("#view-status")).toBeHidden();
  await expect(page.locator(".update")).toHaveCount(data.length);
  await expect(page.locator(".update h3").first()).toHaveText(data[0].title);
  const rollup = page.locator(".rollup");
  await expect(rollup).toContainText(`${data.length} iterations`);
  await expect(rollup).toContainText(`${total("shipped")} shipped`);
  await expect(rollup).toContainText(`${total("proposed")} next`);
  await expect(rollup).toContainText(`${total("learnings")} learnings absorbed`);
});

test("entries link PRs, mark open ones, and filter by kind", async ({ page }) => {
  await page.goto("./#updates");
  const lib = data.find((u) => u.kind === "library")!;
  const card = page.locator(`#u-${lib.id}`);
  await expect(card.locator(".pr")).toHaveCount(lib.prs.length);
  await expect(card.locator(".pr").first()).toHaveAttribute("href", /^https:\/\/github\.com\/mlrcbsousa\/[\w.-]+\/pull\/\d+$/);
  await expect(card.locator(".pr.open")).toHaveCount(lib.prs.filter((p) => p.endsWith("(open)")).length);
  await page.getByLabel("Show").selectOption("library");
  await expect(page.locator(".update")).toHaveCount(data.filter((u) => u.kind === "library").length);
});

test("next up collects every proposal and links back to its iteration", async ({ page }) => {
  await page.goto("./#updates");
  await page.getByRole("button", { name: /Next up/ }).click();
  await expect(page.locator(".backlog li")).toHaveCount(total("proposed"));
  const first = page.locator(".backlog .from").first();
  const title = await first.textContent();
  await first.click();
  await expect(page.locator(".update")).toHaveCount(data.length);
  await expect(page.locator(".update:target h3, .update h3", { hasText: title! }).first()).toBeInViewport();
});

test("a deep link to one update opens the feed at it", async ({ page }) => {
  const u = data[data.length - 1];
  await page.goto(`./#u-${u.id}`);
  await expect(page.locator(`#u-${u.id} h3`)).toBeInViewport();
});

test("Atom feed carries every update", async ({ request }) => {
  const xml = await (await request.get("updates.xml")).text();
  expect(xml).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
  expect(xml.match(/<entry>/g)?.length).toBe(data.length);
});

test("updates fit a phone without sideways scroll @mobile", async ({ page }) => {
  await page.goto("./#updates");
  await expect(page.locator(".update").first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: /Next up/ }).click();
  const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow2).toBeLessThanOrEqual(1);
});
