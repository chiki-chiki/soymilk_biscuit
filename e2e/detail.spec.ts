import { expect, test } from "./fixtures";

test.describe("詳細ページ", () => {
  test("一覧から味のページを開き、入っていたアソートへ移れる", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /^いちご/ }).click();
    await expect(page).toHaveURL(/\/flavors\/strawberry$/);
    await expect(page.getByRole("heading", { level: 1, name: "豆乳ビスケット いちご" })).toBeVisible();

    // 販売記録は「一括表示」風の枠で出る
    const releases = page.getByRole("region", { name: "単品の販売記録" });
    await expect(releases.getByText("名称").first()).toBeVisible();
    await expect(releases.getByText("321円（税込）")).toBeVisible();

    // ログインしていなければ、記録の代わりにログインの案内が出る
    await expect(page.getByRole("region", { name: "あなたの記録" }).getByRole("link", { name: "ログイン" })).toBeVisible();

    const appearances = page.getByRole("region", { name: "入っていたアソート" });
    await appearances.getByRole("link", { name: /お正月パック/ }).first().click();
    await expect(page).toHaveURL(/\/assorts\/new-year-pack$/);
    await expect(page.getByRole("heading", { level: 1, name: "豆乳ビスケット お正月パック" })).toBeVisible();
  });

  test("アソートのページで、販売期ごとの中身と枚数が出る", async ({ page }) => {
    await page.goto("/assorts/assort-pack");
    await expect(page.getByRole("heading", { level: 1, name: "豆乳ビスケット アソートパック" })).toBeVisible();
    const contents2019 = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /2019年12月頃\s*の中身/ }) });
    const matcha = contents2019.getByRole("link", { name: /抹茶ミルク/ });
    await expect(matcha).toBeVisible();
    await expect(matcha).toContainText("6枚");
    // 役割（role）で探すと、描画の途中に一瞬残る仮表示（非表示）を拾わない
    const contents2021 = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /2021年12月頃\s*の中身/ }) });
    await expect(contents2021.getByText("中身の記録はまだありません。")).toBeVisible();
  });

  test("出典のない販売期にだけ「出典なし」が付く", async ({ page }) => {
    // アソートパックは 2021年12月頃 の販売期だけ出典がない（data/seed/assort_releases.csv）
    await page.goto("/assorts/assort-pack");
    const releases = page.getByRole("region", { name: "販売記録と中身" });
    await expect(releases.getByText("出典なし", { exact: true })).toHaveCount(1);
    const unsourced = releases.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /2021年12月頃\s*の中身/ }) });
    await expect(unsourced.getByText("出典なし", { exact: true })).toBeVisible();
    await expect(releases.getByText(/「頃」は推定/)).toBeVisible();

    // いちごの販売期はすべて出典がある
    await page.goto("/flavors/strawberry");
    await expect(page.getByRole("region", { name: "単品の販売記録" }).getByText("出典なし", { exact: true })).toHaveCount(0);
  });

  test("情報フォームへのリンクで、商品名と種別が入った状態で開く", async ({ page }) => {
    await page.goto("/flavors/strawberry");
    await page.getByRole("link", { name: "情報フォーム" }).click();
    await expect(page).toHaveURL(/\/feedback\?kind=correction/);
    await expect(page.getByRole("radio", { name: "掲載情報の誤り" })).toBeChecked();
    await expect(page.getByLabel("商品名（任意）")).toHaveValue("豆乳ビスケット いちご");
  });

  test("存在しない味は「見つかりません」になる", async ({ page }) => {
    await page.goto("/flavors/no-such-flavor");
    await expect(page.getByText(/could not be found|404/i).first()).toBeVisible();
  });
});
