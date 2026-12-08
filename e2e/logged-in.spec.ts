import type { Page } from "@playwright/test";
import { expect, MOCK_URL, test, type TestUser } from "./fixtures";

/** 一覧のタイル。「たべた」のハンコが名前より前に入るので、名前の部分で探す */
const tile = (page: Page, name: string) => page.getByRole("link").filter({ has: page.getByText(name, { exact: true }) });

/** 偽の Supabase に保存されている、そのユーザーの食べた記録 */
async function logsOf(user: TestUser): Promise<Record<string, unknown>[]> {
  const res = await fetch(`${MOCK_URL}/__e2e/users/${user.id}`);
  return ((await res.json()) as { logs: Record<string, unknown>[] }).logs;
}

/** 画面を通さずに食べた記録を入れる（そのユーザー本人として。RLS も本人の行だけを許す） */
async function seedEaten(user: TestUser, flavorSlug: string) {
  const res = await fetch(`${MOCK_URL}/rest/v1/flavors`);
  const flavor = ((await res.json()) as { id: string; slug: string }[]).find((f) => f.slug === flavorSlug)!;
  await fetch(`${MOCK_URL}/rest/v1/user_flavor_logs`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${user.access_token}`, prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ user_id: user.id, flavor_id: flavor.id, eaten: true, memo: null }),
  });
}

test.describe("ログインした状態", () => {
  test("ヘッダーがマイページになり、スタンプカードと「食べた」の絞り込みが出る", async ({ page, user }) => {
    void user;
    await page.goto("/");
    await expect(page.getByRole("link", { name: "マイページ" })).toBeVisible();
    await expect(page.getByRole("link", { name: "ログイン" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "管理" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /食べた味\s*0\s*\/\s*27種/ })).toBeVisible();
    await expect(page.getByRole("group", { name: "記録" })).toBeVisible();
  });

  test("味のページで食べた記録とメモを保存すると、一覧・スタンプカード・マイページに反映される", async ({ page, user }) => {
    await page.goto("/flavors/strawberry");
    const myLog = page.getByRole("region", { name: "あなたの記録" });
    await myLog.getByLabel("食べたことがある").check();
    await myLog.getByLabel(/ひとことメモ/).fill("いちごの香りが強い");
    await myLog.getByRole("button", { name: "保存" }).click();
    await expect(myLog.getByText("保存しました")).toBeVisible();
    await expect.poll(() => logsOf(user)).toEqual([expect.objectContaining({ eaten: true, memo: "いちごの香りが強い" })]);

    // 一覧: ハンコとスタンプカード
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /食べた味\s*1\s*\/\s*27種/ })).toBeVisible();
    await expect(tile(page, "いちご")).toContainText("たべた");
    await expect(tile(page, "ラムレーズン")).not.toContainText("たべた");

    // 「食べた」で絞り込むと、その味だけになる
    await page.getByRole("group", { name: "記録" }).getByText("食べた", { exact: true }).click();
    await page.getByRole("button", { name: "さがす" }).click();
    await expect(page.getByRole("heading", { name: "1件" })).toBeVisible();

    // マイページ
    await page.getByRole("link", { name: "マイページ" }).click();
    await expect(page.getByText(user.email).filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "記録した味（1件）" })).toBeVisible();
    const entry = page.getByRole("link", { name: /豆乳ビスケット いちご/ });
    await expect(entry).toContainText("いちごの香りが強い");
    await expect(entry).toContainText("たべた");
  });

  test("チェックを外してメモを空にすると、記録が消える", async ({ page, user }) => {
    await seedEaten(user, "strawberry");
    await page.goto("/flavors/strawberry");
    const myLog = page.getByRole("region", { name: "あなたの記録" });
    await expect(myLog.getByLabel("食べたことがある")).toBeChecked();
    await myLog.getByLabel("食べたことがある").uncheck();
    await myLog.getByRole("button", { name: "保存" }).click();
    await expect(myLog.getByText("保存しました")).toBeVisible();
    await expect.poll(() => logsOf(user)).toEqual([]);

    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "記録した味（0件）" })).toBeVisible();
  });

  test("アソートのページで、中身の味ごとに「たべた」「まだ」が出る", async ({ page, user }) => {
    await seedEaten(user, "lemon");
    await page.goto("/assorts/assort-pack");
    const contents2019 = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /2019年12月頃\s*の中身/ }) });
    await expect(contents2019.getByRole("link", { name: /レモンクリーム/ })).toContainText("たべた");
    await expect(contents2019.getByRole("link", { name: /抹茶ミルク/ })).toContainText("まだ");
  });

  test("ほかの人の記録は見えない", async ({ page, user }) => {
    void user;
    // 別のユーザーが食べた記録を作っても、ログイン中のユーザーのスタンプカードには出ない
    const other = (await (await fetch(`${MOCK_URL}/__e2e/users`, { method: "POST", body: "{}" })).json()) as TestUser;
    await seedEaten(other, "strawberry");
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /食べた味\s*0\s*\/\s*27種/ })).toBeVisible();
    await expect(tile(page, "いちご")).not.toContainText("たべた");
  });

  test("一般ユーザーは管理画面に入れない", async ({ page, user }) => {
    void user;
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/$/);
  });

  test("ログアウトすると、ログインボタンに戻る", async ({ page, user }) => {
    void user;
    await page.goto("/account");
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("link", { name: "ログイン" })).toBeVisible();
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  });

  test("確認の文字が違うと、アカウントは削除されない", async ({ page, user }) => {
    await page.goto("/account");
    await page.getByLabel(/確認のため「削除」と入力してください/).fill("けす");
    await page.getByRole("button", { name: "削除する" }).click();
    await expect(page.getByText(/削除できませんでした/)).toBeVisible();
    expect((await fetch(`${MOCK_URL}/__e2e/users/${user.id}`)).status).toBe(200);
  });

  test("アカウントを削除すると、記録も消えてログアウトする", async ({ page, user }) => {
    await seedEaten(user, "strawberry");
    await page.goto("/account");
    await page.getByLabel(/確認のため「削除」と入力してください/).fill("削除");
    await page.getByRole("button", { name: "削除する" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("link", { name: "ログイン" })).toBeVisible();
    expect((await fetch(`${MOCK_URL}/__e2e/users/${user.id}`)).status).toBe(404);
  });
});
