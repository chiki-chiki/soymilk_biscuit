import { createHash, randomInt, randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, MOCK_URL, test } from "./fixtures";

type StoredFeedback = Record<string, unknown> & { body: string };

async function storedFeedback(body: string): Promise<StoredFeedback | undefined> {
  const res = await fetch(`${MOCK_URL}/__e2e/feedbacks`);
  const rows = (await res.json()) as StoredFeedback[];
  return rows.find((r) => r.body === body);
}

/**
 * 送信回数の制限（同じ IP から1時間に5件）はテスト同士でも効くので、
 * テストごとに違う送信元 IP を名乗る。
 */
async function useClientIp(page: Page, ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`) {
  await page.setExtraHTTPHeaders({ "X-Forwarded-For": ip });
  return ip;
}

/** アプリと同じ方法で IP をハッシュにする（playwright.config.ts の IP_HASH_SALT と同じソルト） */
const hashIp = (ip: string) => createHash("sha256").update(`e2e:${ip}`).digest("hex");

test.describe("情報フォーム", () => {
  test("種別によって入力欄が変わる", async ({ page }) => {
    await page.goto("/feedback");
    await expect(page.getByRole("radio", { name: "新しいフレーバーの目撃情報" })).toBeChecked();
    await expect(page.getByLabel("店舗名（任意）")).toBeVisible();

    await page.getByText("サイトについて").click();
    await expect(page.getByLabel("店舗名（任意）")).toHaveCount(0);
    await expect(page.getByLabel("商品名（任意）")).toHaveCount(0);
  });

  test("目撃情報を送ると保存される", async ({ page }) => {
    const body = `e2e: 新しい味を見ました ${randomUUID()}`;
    const ip = await useClientIp(page);
    await page.goto("/feedback");
    await page.getByLabel("商品名（任意）").fill("豆乳ビスケット チョコミント");
    await page.getByLabel("店舗名（任意）").fill("テスト店");
    await page.getByLabel("都道府県（任意）").selectOption("東京都");
    await page.getByLabel("価格（税込・任意）").fill("399");
    await page.getByLabel("枚数（任意）").fill("10");
    await page.getByLabel("内容").fill(body);
    await page.getByRole("button", { name: "送信する" }).click();

    await expect(page.getByText("送信しました。ありがとうございます！")).toBeVisible();
    await expect.poll(() => storedFeedback(body)).toMatchObject({
      kind: "sighting",
      product_name: "豆乳ビスケット チョコミント",
      store: "テスト店",
      prefecture: "東京都",
      price: 399,
      pieces: 10,
      reply_email: null,
      user_id: null,
      ip_hash: hashIp(ip),
    });
  });

  test("同じ IP から1時間に5件送ると、6件目は断られる", async ({ page }) => {
    const ip = await useClientIp(page);
    // 同じ IP からの送信が、すでに5件ある状態にする
    for (let i = 0; i < 5; i++) {
      await fetch(`${MOCK_URL}/rest/v1/feedbacks`, {
        method: "POST",
        // フィードバックの追加は service role（アプリの SUPABASE_SECRET_KEY）だけに許されている
        headers: { "content-type": "application/json", authorization: "Bearer e2e-secret-key" },
        body: JSON.stringify({ kind: "site", body: `e2e: 事前の送信 ${i} ${randomUUID()}`, ip_hash: hashIp(ip) }),
      });
    }
    const body = `e2e: 6件目 ${randomUUID()}`;
    await page.goto("/feedback");
    await page.getByLabel("内容").fill(body);
    await page.getByRole("button", { name: "送信する" }).click();
    await expect(page.getByText("送信回数の上限に達しました。しばらく時間をおいてお試しください。")).toBeVisible();
    expect(await storedFeedback(body)).toBeUndefined();
  });

  test("内容が空白だけだと送れない", async ({ page }) => {
    await useClientIp(page);
    await page.goto("/feedback");
    await page.getByLabel("内容").fill("   ");
    await page.getByRole("button", { name: "送信する" }).click();
    await expect(page.getByText("内容を入力してください")).toBeVisible();
    await expect(page.getByText("入力内容を確認してください")).toBeVisible();
  });

  test.describe("ボット判定に失敗したとき", () => {
    test.use({ turnstileToken: "e2e-fail" });

    test("送信されず、案内が出る", async ({ page }) => {
      const body = `e2e: ボット判定 ${randomUUID()}`;
      await useClientIp(page);
      await page.goto("/feedback");
      await page.getByLabel("内容").fill(body);
      await page.getByRole("button", { name: "送信する" }).click();
      await expect(page.getByText(/ボット判定に失敗しました/)).toBeVisible();
      expect(await storedFeedback(body)).toBeUndefined();
    });
  });
});
