/**
 * E2E テスト用の偽の Supabase（PostgREST のごく一部だけ）。
 * data/seed/*.csv を読み込み、アプリが使う問い合わせに答える。
 *
 *   node e2e/mock-supabase.mts   # http://127.0.0.1:54321
 *
 * 対応しているもの:
 *   GET  /rest/v1/<テーブル>               行を返す（絞り込みは「列=eq.値」「列=gte.値」だけ対応、並び替えは無視）
 *   HEAD /rest/v1/<テーブル>               件数（content-range）だけ返す（絞り込みは GET と同じ）
 *   POST /rest/v1/<テーブル>               行を追加する（Prefer: resolution=merge-duplicates なら upsert）
 *   POST /turnstile/siteverify             Turnstile の検証（トークンが "e2e-pass" なら合格）
 *   PATCH / DELETE /rest/v1/<テーブル>     絞り込んだ行を更新・削除する
 *   GET  /auth/v1/user                     アクセストークンのユーザー
 *   POST /auth/v1/logout                   ログアウト
 *   DELETE /auth/v1/admin/users/<id>        ユーザーの削除（SUPABASE_SECRET_KEY のときだけ）
 *   GET  /__e2e/feedbacks                  保存したフィードバック（テストからの確認用）
 *   POST /__e2e/users                      テスト用ユーザーを作り、トークンを返す（{"role":"admin"} で管理者）
 *   GET  /__e2e/users/<id>                 ユーザーと、その食べた記録（テストからの確認用）
 *
 * 読み書きできる行は supabase/migrations の RLS と同じ規則で絞る。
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

const tables: Record<string, Row[]> = { ...loadCatalog(), feedbacks: [], profiles: [], user_flavor_logs: [] };

// ---------------------------------------------------------------------------
// ログイン（Supabase Auth のごく一部）
// ---------------------------------------------------------------------------

/** アプリの SUPABASE_SECRET_KEY（playwright.config.ts と同じ値）。これで来たリクエストは RLS を迂回する */
const SECRET_KEY = process.env.MOCK_SUPABASE_SECRET_KEY ?? "e2e-secret-key";

type User = { id: string; email: string; access_token: string };
const users = new Map<string, User>();

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

/**
 * HS256 のアクセストークンを作る。HS256 のトークンは supabase-js が自分で検証せず、
 * GET /auth/v1/user に問い合わせて確かめるので、署名の鍵は何でもよい。
 */
function signJwt(payload: Record<string, unknown>): string {
  const head = `${b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64url(JSON.stringify(payload))}`;
  return `${head}.${createHash("sha256").update(`e2e:${head}`).digest("base64url")}`;
}

function userFromToken(token: string | undefined): User | null {
  if (!token) return null;
  for (const u of users.values()) if (u.access_token === token) return u;
  return null;
}

function createUser(role: "user" | "admin"): User & { refresh_token: string } {
  const id = uuid(`user:${Date.now()}:${Math.random()}`);
  const email = `e2e-${id.slice(0, 8)}@example.com`;
  const now = Math.floor(Date.now() / 1000);
  const access_token = signJwt({
    sub: id,
    email,
    aud: "authenticated",
    role: "authenticated",
    iat: now,
    exp: now + 24 * 60 * 60,
    session_id: uuid(`session:${id}`),
  });
  const user = { id, email, access_token };
  users.set(id, user);
  tables.profiles.push({ id, email, role, created_at: new Date().toISOString() });
  return { ...user, refresh_token: `refresh-${id}` };
}

function deleteUser(id: string) {
  users.delete(id);
  tables.profiles = tables.profiles.filter((p) => p.id !== id);
  tables.user_flavor_logs = tables.user_flavor_logs.filter((l) => l.user_id !== id);
  for (const f of tables.feedbacks) if (f.user_id === id) f.user_id = null;
}

function authUserJson(u: User) {
  return {
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    created_at: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// 行レベルセキュリティ（supabase/migrations の RLS と同じ規則）
// ---------------------------------------------------------------------------

type Caller = { kind: "service" } | { kind: "anon" } | { kind: "user"; id: string; admin: boolean };

const CATALOG = new Set(["flavors", "assorts", "flavor_releases", "assort_releases", "assort_contents"]);
/** upsert のときに同じ行とみなす列（主キー） */
const PRIMARY_KEY: Record<string, string[]> = {
  user_flavor_logs: ["user_id", "flavor_id"],
  profiles: ["id"],
  feedbacks: ["id"],
};

function callerOf(authorization: string | undefined): Caller {
  const token = authorization?.replace(/^Bearer\s+/i, "");
  if (token === SECRET_KEY) return { kind: "service" };
  const u = userFromToken(token);
  if (!u) return { kind: "anon" };
  const admin = tables.profiles.some((p) => p.id === u.id && p.role === "admin");
  return { kind: "user", id: u.id, admin };
}

/** 読める行 */
function visible(table: string, c: Caller, rows: Row[]): Row[] {
  if (c.kind === "service" || CATALOG.has(table)) return rows;
  if (c.kind === "anon") return [];
  if (table === "profiles") return rows.filter((r) => r.id === c.id);
  if (table === "user_flavor_logs") return rows.filter((r) => r.user_id === c.id);
  if (table === "feedbacks") return c.admin ? rows : [];
  return [];
}

/** 書き込める行か */
function writable(table: string, c: Caller, row: Row, op: "insert" | "update" | "delete"): boolean {
  if (c.kind === "service") return true;
  if (c.kind === "anon") return false;
  if (CATALOG.has(table)) return c.admin;
  if (table === "user_flavor_logs") return row.user_id === c.id;
  if (table === "feedbacks") return op === "update" && c.admin;
  return false;
}

/** PostgREST の絞り込みのうち、アプリが使う eq と gte だけを適用する */
function applyFilters(rows: Row[], params: URLSearchParams): Row[] {
  let out = rows;
  for (const [col, expr] of params) {
    const m = /^(eq|gte)\.(.*)$/.exec(expr);
    if (!m) continue; // select・order・on_conflict などは無視
    const [, op, value] = m;
    out = out.filter((r) => {
      const v = r[col] == null ? null : String(r[col]);
      return op === "eq" ? v === value : v !== null && v >= value;
    });
  }
  return out;
}

/** テーブルごとの列の既定値（マイグレーションの default と同じ） */
function withDefaults(table: string, input: Row): Row {
  const now = new Date().toISOString();
  if (table === "feedbacks") return { id: uuid(`feedback:${now}:${Math.random()}`), status: "open", created_at: now, updated_at: now, ...input };
  if (table === "user_flavor_logs") return { eaten: true, memo: null, ...input, updated_at: now };
  return input;
}

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

/** Prefer: return=representation のときだけ行を返す。.single() のときは object で返す */
function sendRows(res: ServerResponse, status: number, req: { headers: Record<string, string | string[] | undefined> }, rows: Row[]) {
  const prefer = String(req.headers.prefer ?? "");
  if (!prefer.includes("return=representation")) return send(res, status, undefined);
  const single = String(req.headers.accept ?? "").includes("vnd.pgrst.object");
  return send(res, status, single ? rows[0] : rows);
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = Buffer.concat(chunks).toString("utf8");
  const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");

  // --- Turnstile ---
  if (url.pathname === "/turnstile/siteverify" && req.method === "POST") {
    return send(res, 200, { success: new URLSearchParams(body).get("response") === "e2e-pass" });
  }

  // --- テストから使う口 ---
  if (url.pathname === "/__e2e/feedbacks") return send(res, 200, tables.feedbacks);
  if (url.pathname === "/__e2e/users" && req.method === "POST") {
    const { role } = (body ? JSON.parse(body) : {}) as { role?: "user" | "admin" };
    return send(res, 201, createUser(role === "admin" ? "admin" : "user"));
  }
  const userPath = /^\/__e2e\/users\/([\w-]+)$/.exec(url.pathname);
  if (userPath && req.method === "GET") {
    const u = users.get(userPath[1]);
    if (!u) return send(res, 404, { message: "not found" });
    return send(res, 200, { ...u, logs: tables.user_flavor_logs.filter((l) => l.user_id === u.id) });
  }

  // --- Supabase Auth ---
  if (url.pathname === "/auth/v1/user" && req.method === "GET") {
    const u = userFromToken(bearer);
    if (!u) return send(res, 401, { code: 401, error_code: "bad_jwt", msg: "invalid JWT" });
    return send(res, 200, authUserJson(u));
  }
  if (url.pathname === "/auth/v1/logout" && req.method === "POST") return send(res, 204, undefined);
  const adminUser = /^\/auth\/v1\/admin\/users\/([\w-]+)$/.exec(url.pathname);
  if (adminUser && req.method === "DELETE") {
    if (bearer !== SECRET_KEY) return send(res, 403, { msg: "forbidden" });
    deleteUser(adminUser[1]);
    return send(res, 200, {});
  }

  // --- PostgREST ---
  const m = /^\/rest\/v1\/(\w+)$/.exec(url.pathname);
  const table = m?.[1];
  if (!table || !tables[table]) return send(res, 404, { message: `unknown path ${url.pathname}` });
  const caller = callerOf(req.headers.authorization);
  const matched = applyFilters(visible(table, caller, tables[table]), url.searchParams);

  if (req.method === "HEAD" || req.method === "GET") {
    const range = { "content-range": `0-${Math.max(matched.length - 1, 0)}/${matched.length}` };
    return send(res, 200, req.method === "HEAD" ? undefined : matched, range);
  }

  if (req.method === "POST") {
    const parsed = JSON.parse(body) as Row | Row[];
    const inputs = (Array.isArray(parsed) ? parsed : [parsed]).map((r) => withDefaults(table, r));
    if (!inputs.every((r) => writable(table, caller, r, "insert"))) {
      return send(res, 403, { code: "42501", message: `new row violates row-level security policy for table "${table}"` });
    }
    const merge = String(req.headers.prefer ?? "").includes("resolution=merge-duplicates");
    const pk = PRIMARY_KEY[table] ?? ["id"];
    const saved = inputs.map((input) => {
      const existing = merge ? tables[table].find((r) => pk.every((k) => r[k] === input[k])) : undefined;
      if (existing) return Object.assign(existing, input);
      tables[table].push(input);
      return input;
    });
    return sendRows(res, 201, req, saved);
  }

  if (req.method === "PATCH") {
    const patch = JSON.parse(body) as Row;
    const targets = matched.filter((r) => writable(table, caller, r, "update"));
    for (const r of targets) Object.assign(r, patch, "updated_at" in r ? { updated_at: new Date().toISOString() } : {});
    return sendRows(res, 200, req, targets);
  }

  if (req.method === "DELETE") {
    const targets = new Set(matched.filter((r) => writable(table, caller, r, "delete")));
    tables[table] = tables[table].filter((r) => !targets.has(r));
    return sendRows(res, 200, req, [...targets]);
  }

  send(res, 405, { message: "method not allowed" });
}).listen(PORT, "127.0.0.1", () => {
  const n = (t: string) => tables[t].length;
  console.log(`mock supabase on :${PORT} (flavors ${n("flavors")}, assorts ${n("assorts")})`);
});
