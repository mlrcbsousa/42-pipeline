// Tests run against site/ (board at /, docs at /docs/, built by `make site`),
// served under the same base path as GitHub Pages, with every git host and demo
// site mocked (e2e/mock.ts) so they need no tokens. After a deploy, SITE_URL
// points them at the live site and EXPECT_SHA checks it serves the deployed commit.
import { defineConfig, devices } from "@playwright/test";

const live = process.env.SITE_URL;
const base = (process.env.SITE_BASE ?? "/42-pipeline").replace(/\/$/, "");
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  retries: live ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: live ? live.replace(/\/?$/, "/") : `http://localhost:8010${base}/`,
    trace: "off",
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
    { name: "iphone", use: { ...devices["iPhone 14"], browserName: "chromium" }, grep: /@mobile/ },
  ],
  webServer: live
    ? undefined
    : {
        command: `mkdir -p ../../.serve && ln -sfn ../site ../../.serve${base} && python3 -m http.server 8010 --directory ../../.serve`,
        url: `http://localhost:8010${base}/`,
        reuseExistingServer: true,
      },
});
