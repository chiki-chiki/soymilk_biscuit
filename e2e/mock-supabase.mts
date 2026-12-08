/**
 * E2E テスト用の偽の Supabase（PostgREST のごく一部だけ）。
 * data/seed/*.csv を読み込み、アプリが使う問い合わせに答える。
 *
 *   node e2e/mock-supabase.mts   # http://127.0.0.1:54321
 *
 * 対応しているもの:
 *   GET  /rest/v1/<テーブル>               行を返す（絞り込みは「列=eq.値」「列=gte.値」だけ対応、並び替えは無視）
 *   HEAD /rest/v1/<テーブル>               件数（content-range）だけ返す（絞り込みは GET と同じ）
 *   POST /rest/v1/feedbacks                受け取った内容を保存して返す
 *   POST /turnstile/siteverify             Turnstile の検証（トークンが "e2e-pass" なら合格）
 *   GET  /__e2e/feedbacks                  保存したフィードバック（テストからの確認用）
 *   POST /__e2e/reset                      保存したフィードバックを消す
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import { join } from "node:path";
import { parseCsv } from "../scripts/seed-from-csv.mts";

const PORT = Number(process.env.MOCK_SUPABASE_PORT ?? 54321);
const SEED_DIR = join(import.meta.dirname, "..", "data", "seed");

type Row = Record<string, unknown>;

/** キーから毎回同じ UUID を作る（テストの実行ごとに ID が変わらないように） */
function uuid(key: string): string {
  const h = createHash("md5").update(key).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const read = (name: string) => parseCsv(readFileSync(join(SEED_DIR, name), "utf8"));
const nul = (v: string | undefined) => (v ? v : null);
const int = (v: string | undefined) => (v ? Number(v) : null);
const urls = (v: string | undefined) => (v ?? "").split(/\s*\|\s*|\s+/).filter((u) => /^https?:\/\//.test(u));

/** seed.sql と同じ規則で CSV の1行を販売期の行にする */
function release(r: Record<string, string>, parentCol: string, parentId: string): Row {
  return {
    id: uuid(`release:${r.release_id}`),
    code: r.release_id,
    [parentCol]: parentId,
    started_on: nul(r.started_on),
    started_precision: nul(r.started_precision),
    started_confidence: r.started_confidence || "estimated",
    ended_on: nul(r.ended_on),
    ended_precision: nul(r.ended_precision),
    ended_confidence: r.ended_confidence || "estimated",
    on_sale: r.on_sale === "true",
    price: int(r.price),
    price_tax: r.price ? r.price_tax || "unknown" : null,
    pieces: int(r.pieces),
    renewal_note: nul(r.renewal_note),
    source_urls: urls(r.source_urls),
    notes: nul(r.notes),
  };
}

function loadCatalog(): Record<string, Row[]> {
  const flavors = read("flavors.csv").map((r) => ({
    id: uuid(`flavor:${r.slug}`),
    slug: r.slug,
    name: r.name,
    name_kana: nul(r.name_kana),
    description: nul(r.description),
    notes: nul(r.notes),
    assort_only: r.assort_only ? r.assort_only === "true" : /アソート限定/.test(r.notes ?? ""),
    color: r.color ? r.color.toLowerCase() : null,
    image_path: null,
  }));
  const assorts = read("assorts.csv").map((r) => ({
    id: uuid(`assort:${r.slug}`),
    slug: r.slug,
    name: r.name,
    name_kana: nul(r.name_kana),
    description: nul(r.description),
    notes: nul(r.notes),
    color: r.color ? r.color.toLowerCase() : null,
    image_path: null,
  }));
  const flavorReleases = read("flavor_releases.csv").map((r) => release(r, "flavor_id", uuid(`flavor:${r.flavor_slug}`)));
  // 調査用 CSV では列名が flavor_slug になっている場合がある（seed-from-csv.mts と同じ扱い）
  const assortReleases = read("assort_releases.csv").map((r) =>
    release(r, "assort_id", uuid(`assort:${r.assort_slug || r.flavor_slug}`)),
  );
  const assortContents = read("assort_contents.csv").map((r) => ({
    assort_release_id: uuid(`release:${r.assort_release_id}`),
    flavor_id: uuid(`flavor:${r.flavor_slug}`),
    pieces: int(r.pieces),
    source_urls: urls(r.source_urls),
    notes: nul(r.notes),
  }));
  return {
    flavors,
    assorts,
    flavor_releases: flavorReleases,
    assort_releases: assortReleases,
    assort_contents: assortContents,
  };
}

const tables: Record<string, Row[]> = { ...loadCatalog(), feedbacks: [] };

/** PostgREST の絞り込みのうち、アプリが使う eq と gte だけを適用する */
function applyFilters(rows: Row[], params: URLSearchParams): Row[] {
  let out = rows;
  for (const [col, expr] of params) {
    const m = /^(eq|gte)\.(.*)$/.exec(expr);
    if (!m) continue; // select や order などは無視
    const [, op, value] = m;
    out = out.filter((r) => {
      const v = r[col] == null ? null : String(r[col]);
      return op === "eq" ? v === value : v !== null && v >= value;
    });
  }
  return out;
}

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = Buffer.concat(chunks).toString("utf8");

  if (url.pathname === "/turnstile/siteverify" && req.method === "POST") {
    return send(res, 200, { success: new URLSearchParams(body).get("response") === "e2e-pass" });
  }
  if (url.pathname === "/__e2e/feedbacks") return send(res, 200, tables.feedbacks);
  if (url.pathname === "/__e2e/reset" && req.method === "POST") {
    tables.feedbacks = [];
    return send(res, 200, { ok: true });
  }

  const m = /^\/rest\/v1\/(\w+)$/.exec(url.pathname);
  const rows = m && tables[m[1]];
  if (!m || !rows) return send(res, 404, { message: `unknown path ${url.pathname}` });
  const matched = applyFilters(rows, url.searchParams);
  const range = { "content-range": `0-${Math.max(matched.length - 1, 0)}/${matched.length}` };

  if (req.method === "HEAD") return send(res, 200, undefined, range);
  if (req.method === "GET") return send(res, 200, matched, range);
  if (req.method === "POST" && m[1] === "feedbacks") {
    const input = JSON.parse(body) as Row;
    const now = new Date().toISOString();
    const row = { id: uuid(`feedback:${now}:${rows.length}`), status: "open", created_at: now, updated_at: now, ...input };
    rows.push(row);
    // .single() のときは object、それ以外は配列で返す（PostgREST と同じ）
    const single = (req.headers.accept ?? "").includes("vnd.pgrst.object");
    return send(res, 201, single ? row : [row]);
  }
  send(res, 405, { message: "method not allowed" });
}).listen(PORT, "127.0.0.1", () => {
  const n = (t: string) => tables[t].length;
  console.log(`mock supabase on :${PORT} (flavors ${n("flavors")}, assorts ${n("assorts")})`);
});
