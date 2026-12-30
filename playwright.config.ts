import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const baseURL = "http://127.0.0.1:3194";
const adminURL = "http://127.0.0.1:3195";
const fixture = "http://127.0.0.1:3196";
const channel =
  process.env.PLAYWRIGHT_CHANNEL ||
  (existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe")
    ? "chrome"
    : undefined);
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 40000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    channel,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: [
    { command: "node --import tsx tests/fixture.ts", url: fixture },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3197",
      url: "http://127.0.0.1:3197/admin",
      env: {
        SUPABASE_URL: fixture,
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_unavailable",
        SITE_URL: "http://127.0.0.1:3197",
      },
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3194",
      url: baseURL,
      env: {
        SUPABASE_URL: "",
        SUPABASE_PUBLISHABLE_KEY: "",
        SITE_URL: baseURL,
      },
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3195",
      url: adminURL + "/admin",
      env: {
        SUPABASE_URL: fixture,
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_only",
        SITE_URL: adminURL,
      },
    },
  ],
});
