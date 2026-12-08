import { test as base, expect } from "@playwright/test";

export const MOCK_URL = "http://127.0.0.1:54321";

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

export const test = base.extend<Options>({
  // 偽の検証先（mock-supabase.mts）は "e2e-pass" だけを合格にする
  turnstileToken: ["e2e-pass", { option: true }],
  // 第2引数は Playwright では慣例的に use だが、React の use() と紛らわしいので provide と呼ぶ
  page: async ({ page, turnstileToken }, provide) => {
    await page.route("https://challenges.cloudflare.com/**", (route) =>
      route.fulfill({ contentType: "application/javascript", body: fakeTurnstile(turnstileToken) }),
    );
    await provide(page);
  },
});

export { expect };
