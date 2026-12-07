import { createPublicClient } from "@/lib/supabase/public";

/**
 * Supabase の無料プランは、しばらくアクセスがないとプロジェクトが一時停止する。
 * Vercel の定期実行（vercel.json の crons）から1日1回呼び、軽い問い合わせで止まらないようにする。
 *
 * Vercel は環境変数 CRON_SECRET を設定すると、定期実行のリクエストに
 * `Authorization: Bearer <CRON_SECRET>` を付けて送る。それ以外からの呼び出しは断る。
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { count, error } = await createPublicClient().from("flavors").select("id", { count: "exact", head: true });
  if (error) {
    console.error("keep-alive: Supabase に問い合わせできませんでした", error);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true, flavors: count });
}
