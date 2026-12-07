import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // e2e/ は Playwright のテストなので vitest では実行しない
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
