import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3100;
const MOCK_PORT = 54321;

/** アプリを偽の Supabase につなぐための環境変数（ビルド時と起動時の両方で使う） */
export const E2E_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK_PORT}`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "e2e-publishable-key",
  SUPABASE_SECRET_KEY: "e2e-secret-key",
  NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${APP_PORT}`,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "e2e-site-key",
  TURNSTILE_SECRET_KEY: "e2e-turnstile-secret",
  TURNSTILE_VERIFY_URL: `http://127.0.0.1:${MOCK_PORT}/turnstile/siteverify`,
  CRON_SECRET: "e2e-cron-secret",
  IP_HASH_SALT: "e2e",
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    locale: "ja-JP",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "node e2e/mock-supabase.mts",
      url: `http://127.0.0.1:${MOCK_PORT}/__e2e/feedbacks`,
      env: { MOCK_SUPABASE_PORT: String(MOCK_PORT) },
      reuseExistingServer: !process.env.CI,
    },
    {
      // 本番と同じくビルドしてから起動する（CI では先に build 済みなら E2E_SKIP_BUILD=1 で省略）
      command: `${process.env.E2E_SKIP_BUILD ? "" : "npx next build && "}npx next start -p ${APP_PORT}`,
      url: `http://127.0.0.1:${APP_PORT}/login`,
      env: E2E_ENV,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
