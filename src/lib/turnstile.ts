import "server-only";

/** Cloudflare Turnstile のトークンを検証する。開発環境で秘密鍵が未設定なら検証を省略する */
export async function verifyTurnstile(token: string | null, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  // E2E テストでは偽の検証先に差し替える（未設定なら本物の Cloudflare）
  const verifyUrl = process.env.TURNSTILE_VERIFY_URL ?? "https://challenges.cloudflare.com/turnstile/v0/siteverify";
  const res = await fetch(verifyUrl, { method: "POST", body });
  if (!res.ok) return false;
  const data = (await res.json()) as { success: boolean };
  return data.success;
}
