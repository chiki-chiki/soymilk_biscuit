import { randomUUID } from "node:crypto";
import { expect, MOCK_URL, test } from "./fixtures";

type StoredFeedback = { id: string; body: string; status: string; admin_note: string | null; related_flavor_id: string | null };

/** アプリと同じく service role でフィードバックを入れる */
async function seedFeedback(body: string): Promise<void> {
  await fetch(`${MOCK_URL}/rest/v1/feedbacks`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer e2e-secret-key" },
    body: JSON.stringify({ kind: "correction", body, product_name: "豆乳ビスケット いちご" }),
  });
}

async function storedFeedback(body: string): Promise<StoredFeedback | undefined> {
  const rows = (await (await fetch(`${MOCK_URL}/__e2e/feedbacks`)).json()) as StoredFeedback[];
  return rows.find((r) => r.body === body);
}

test.describe("管理画面", () => {
  test("ヘッダーに「管理」が出て、未対応のフィードバックが並ぶ", async ({ page, admin }) => {
    void admin;
    const body = `e2e: 価格が違います ${randomUUID()}`;
    await seedFeedback(body);
    await page.goto("/");
    await page.getByRole("link", { name: "管理" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("link", { name: new RegExp(body) })).toBeVisible();
  });

  test("フィードバックを反映済みにして、反映先の味とメモを残せる", async ({ page, admin }) => {
    void admin;
    const body = `e2e: 枚数が違います ${randomUUID()}`;
    await seedFeedback(body);
    await page.goto("/admin");
    await page.getByRole("link", { name: new RegExp(body) }).click();
    await expect(page).toHaveURL(/\/admin\/feedback\//);
    // Next.js は「戻る」に備えて前のページを非表示で残すので、見えている要素だけを見る
    await expect(page.getByText(body).filter({ visible: true })).toBeVisible();

    await page.getByLabel("状態").selectOption({ label: "反映済み" });
    await page.getByLabel("反映先の味").selectOption({ label: "豆乳ビスケット いちご" });
    await page.getByLabel("管理メモ").fill("10枚に修正した");
    await page.getByRole("button", { name: "保存" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // 未対応の一覧からは消え、反映済みの一覧に移る
    await expect(page.getByRole("link", { name: new RegExp(body) })).toHaveCount(0);
    await page.getByRole("link", { name: "反映済み" }).click();
    await expect(page.getByRole("link", { name: new RegExp(body) })).toBeVisible();
    await expect.poll(() => storedFeedback(body)).toMatchObject({ status: "resolved", admin_note: "10枚に修正した" });
    expect((await storedFeedback(body))?.related_flavor_id).toBeTruthy();
  });

  test("カタログ編集の一覧に、味とアソートが並ぶ", async ({ page, admin }) => {
    void admin;
    await page.goto("/admin/catalog");
    await expect(page.getByRole("heading", { name: "味（27）" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "アソート（6）" })).toBeVisible();
    await page.getByRole("link", { name: /豆乳ビスケット いちご/ }).click();
    await expect(page).toHaveURL(/\/admin\/flavors\/strawberry$/);
    await expect(page.getByLabel("名前")).toHaveValue("豆乳ビスケット いちご");
  });
});
