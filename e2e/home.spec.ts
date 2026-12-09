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

  test("入力するだけで絞り込まれ、カタカナでもひらがなのよみで見つかる", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "キーワード" }).fill("マッチャ");
    // ボタンを押さなくても結果と URL が変わる
    await expect(page.getByRole("heading", { name: /^2件/ })).toBeVisible();
    await expect(page).toHaveURL(/q=%E3%83%9E%E3%83%83%E3%83%81%E3%83%A3/);
    await expect(page.getByRole("link", { name: /^抹茶ミルク/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^宇治抹茶クリーム/ })).toBeVisible();
  });

  test("チップを押した瞬間に種類で絞り込まれ、条件をクリアで戻せる", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "条件をクリア" })).toHaveCount(0);
    await page.getByRole("group", { name: "種類" }).getByText("アソート", { exact: true }).click();
    await expect(page.getByRole("heading", { name: /^6件/ })).toContainText("全33件中");
    await expect(page).toHaveURL(/kind=assort/);
    await expect(page.getByRole("link", { name: /^いちご/ })).toHaveCount(0);

    await page.getByRole("button", { name: "条件をクリア" }).click();
    await expect(page.getByRole("heading", { name: "33件" })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test("絞り込んだ URL を開くと、同じ条件で表示される", async ({ page }) => {
    await page.goto("/?kind=assort&q=%E3%81%8A%E6%AD%A3%E6%9C%88");
    await expect(page.getByRole("searchbox", { name: "キーワード" })).toHaveValue("お正月");
    await expect(page.getByRole("group", { name: "種類" }).getByRole("radio", { name: "アソート" })).toBeChecked();
    await expect(page.getByRole("heading", { name: /^1件/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /お正月パック/ })).toBeVisible();
  });

  test("見つからないときは案内が出て、条件を外せる", async ({ page }) => {
    await page.goto("/?q=存在しない味");
    await expect(page.getByText("条件に合うものがありません")).toBeVisible();
    await page.getByRole("button", { name: "絞り込みを外す" }).click();
    await expect(page.getByRole("heading", { name: "33件" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "キーワード" })).toHaveValue("");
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
