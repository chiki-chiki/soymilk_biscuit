import { expect, test } from "./fixtures";

test.describe("ログインが必要なページ", () => {
  for (const path of ["/account", "/admin"]) {
    test(`${path} はログイン画面に移り、戻り先が付く`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}$`));
      await expect(page.getByRole("heading", { level: 1, name: "ログイン" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Googleでログイン" })).toBeVisible();
      await expect(page.getByRole("button", { name: "ログインリンクを送る" })).toBeVisible();
    });
  }
});

test.describe("定期アクセス（/api/keep-alive）", () => {
  test("合言葉がないと断る", async ({ request }) => {
    const res = await request.get("/api/keep-alive");
    expect(res.status()).toBe(401);
  });

  test("合言葉が違うと断る", async ({ request }) => {
    const res = await request.get("/api/keep-alive", { headers: { Authorization: "Bearer wrong" } });
    expect(res.status()).toBe(401);
  });

  test("正しい合言葉なら、データベースに問い合わせて件数を返す", async ({ request }) => {
    const res = await request.get("/api/keep-alive", { headers: { Authorization: "Bearer e2e-cron-secret" } });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true, flavors: 27 });
  });
});
