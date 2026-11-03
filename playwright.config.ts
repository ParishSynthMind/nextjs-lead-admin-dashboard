import { defineConfig, devices } from "@playwright/test";
import { randomBytes, scryptSync } from "node:crypto";

/**
 * By default this builds the app and starts it on :3100 with a throwaway login and session secret.
 * Set PLAYWRIGHT_BASE_URL (plus E2E_EMAIL and E2E_PASSWORD) to run the same tests against a deployed copy.
 */
const external = process.env.PLAYWRIGHT_BASE_URL;
const port = 3100;

if (!external) {
  process.env.E2E_EMAIL ??= "admin@example.com";
  process.env.E2E_PASSWORD ??= randomBytes(12).toString("base64url");
}

function hash(password: string): string {
  const salt = randomBytes(16);
  return ["scrypt", 16384, 8, 1, salt.toString("base64"), scryptSync(password, salt, 64).toString("base64")].join("$");
}

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: external ?? `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: external
    ? undefined
    : {
        command: `npx next build && npx next start -p ${port}`,
        url: `http://127.0.0.1:${port}/api/health`,
        timeout: 180_000,
        reuseExistingServer: false,
        env: {
          DATA_SOURCE: process.env.DATA_SOURCE ?? "demo",
          SUPABASE_URL: process.env.SUPABASE_URL ?? "",
          SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
          ADMIN_EMAIL: process.env.E2E_EMAIL!,
          ADMIN_PASSWORD_HASH: hash(process.env.E2E_PASSWORD!),
          SESSION_SECRET: randomBytes(48).toString("base64"),
        },
      },
});
