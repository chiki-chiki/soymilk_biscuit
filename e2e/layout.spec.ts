import { expect, test } from "./fixtures";

const PAGES = ["/", "/flavors/strawberry", "/assorts/assort-pack", "/feedback", "/login"];

test.describe("レイアウト", () => {
  for (const path of PAGES) {
    test(`${path} は横にはみ出さない`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
