import { test as base, expect, type BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";

export const MOCK_URL = "http://127.0.0.1:54321";
const APP_HOST = "127.0.0.1";

export type TestUser = { id: string; email: string; access_token: string; refresh_token: string };

/**
 * 偽の Supabase にテスト用ユーザーを作り、ログイン済みの cookie をブラウザに入れる。
 * cookie は @supabase/ssr 自身に組み立てさせるので、アプリが読む形式と必ず一致する。
 */
async function loginAs(context: BrowserContext, role: "user" | "admin"): Promise<TestUser> {
  const res = await fetch(`${MOCK_URL}/__e2e/users`, { method: "POST", body: JSON.stringify({ role }) });
  const user = (await res.json()) as TestUser;

  const cookies: { name: string; value: string; options: { maxAge?: number; sameSite?: unknown } }[] = [];
  const supabase = createServerClient(MOCK_URL, "e2e-publishable-key", {
    cookies: {
      getAll: () => [],
      setAll: (toSet) => {
        cookies.push(...toSet);
      },
    },
  });
  const { error } = await supabase.auth.setSession({ access_token: user.access_token, refresh_token: user.refresh_token });
  if (error) throw error;

  await context.addCookies(
    cookies.map(({ name, value }) => ({ name, value, domain: APP_HOST, path: "/", sameSite: "Lax" as const })),
  );
  return user;
}

/** 本物の Turnstile の代わりに、フォームへ決まったトークンを入れるだけのスクリプト */
function fakeTurnstile(token: string) {
  return `
    (function () {
      function fill() {
        document.querySelectorAll(".cf-turnstile").forEach(function (el) {
          if (el.querySelector('input[name="cf-turnstile-response"]')) return;
          var input = document.createElement("input");
          input.type = "hidden";
          input.name = "cf-turnstile-response";
          input.value = ${JSON.stringify(token)};
          el.appendChild(input);
        });
      }
      fill();
      new MutationObserver(fill).observe(document.documentElement, { childList: true, subtree: true });
    })();
  `;
}

type Options = { turnstileToken: string };
type Fixtures = {
  /** ログインした一般ユーザー（テストごとに別のユーザー） */
  user: TestUser;
  /** ログインした管理者（テストごとに別のユーザー） */
  admin: TestUser;
};

export const test = base.extend<Options & Fixtures>({
  // 偽の検証先（mock-supabase.mts）は "e2e-pass" だけを合格にする
  turnstileToken: ["e2e-pass", { option: true }],
  // 第2引数は Playwright では慣例的に use だが、React の use() と紛らわしいので provide と呼ぶ
  page: async ({ page, turnstileToken }, provide) => {
    await page.route("https://challenges.cloudflare.com/**", (route) =>
      route.fulfill({ contentType: "application/javascript", body: fakeTurnstile(turnstileToken) }),
    );
    await provide(page);
  },
  user: async ({ context }, provide) => {
    await provide(await loginAs(context, "user"));
  },
  admin: async ({ context }, provide) => {
    await provide(await loginAs(context, "admin"));
  },
});

export { expect };
