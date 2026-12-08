import { expect, test } from "./fixtures";

test.describe("トップページ", () => {
  test("見出しと、味・アソートの一覧が出る", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /豆乳ビスケット\s*図鑑/ })).toBeVisible();
    // 初期データは味 27 種とアソート 6 種
    await expect(page.getByText("33しゅるい")).toBeVisible();
    await expect(page.getByRole("heading", { name: "33件" })).toBeVisible();
    // 一覧では共通の「豆乳ビスケット」を省いた名前で出る
    await expect(page.getByRole("link", { name: /^いちご/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^アソートパック/ })).toBeVisible();
  });

  test("カタカナで検索しても、ひらがなのよみで見つかる", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "キーワード" }).fill("マッチャ");
    await page.getByRole("button", { name: "さがす" }).click();
    await expect(page).toHaveURL(/q=%E3%83%9E%E3%83%83%E3%83%81%E3%83%A3/);
    await expect(page.getByRole("heading", { name: "2件" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^抹茶ミルク/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^宇治抹茶クリーム/ })).toBeVisible();
  });

  test("種類で絞り込める", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("group", { name: "種類" }).getByText("アソート", { exact: true }).click();
    await page.getByRole("button", { name: "さがす" }).click();
    await expect(page).toHaveURL(/kind=assort/);
    await expect(page.getByRole("heading", { name: "6件" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^いちご/ })).toHaveCount(0);
  });

  test("見つからないときは案内が出て、条件を外せる", async ({ page }) => {
    await page.goto("/?q=存在しない味");
    await expect(page.getByText("条件に合うものがありません")).toBeVisible();
    await page.getByRole("link", { name: "絞り込みを外して" }).click();
    await expect(page.getByRole("heading", { name: "33件" })).toBeVisible();
  });

  test("掲載情報が調査中であることの但し書きが出て、情報フォームへ移れる", async ({ page }) => {
    await page.goto("/");
    const notice = page.getByRole("complementary", { name: "掲載情報について" });
    await expect(notice).toContainText("調べている途中");
    await expect(notice).toContainText("「頃」は推定");
    await notice.getByRole("link", { name: "情報フォーム" }).click();
    await expect(page).toHaveURL(/\/feedback\?kind=correction$/);
    await expect(page.getByRole("radio", { name: "掲載情報の誤り" })).toBeChecked();
  });

  test("ログインしていないときは「食べた」の絞り込みとスタンプカードが出ない", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("group", { name: "記録" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /食べた味/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "ログイン" })).toBeVisible();
  });
});
