"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Swatch } from "@/components/swatch";
import type { CatalogItem } from "@/lib/catalog";
import { filterCatalog, isEaten, type CatalogFilter } from "@/lib/filter";
import { formatPartialDate } from "@/lib/format";
import { shortName } from "@/lib/search";

const DEFAULT_FILTER: CatalogFilter = { q: "", kind: "all", year: null, sale: "all", eaten: "all" };

/** 既定値でない条件だけを URL のクエリにする */
function toQuery(f: CatalogFilter): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.kind !== "all") p.set("kind", f.kind);
  if (f.sale !== "all") p.set("sale", f.sale);
  if (f.eaten !== "all") p.set("eaten", f.eaten);
  if (f.year) p.set("year", String(f.year));
  const s = p.toString();
  return s ? `?${s}` : "";
}

const isDefault = (f: CatalogFilter) => toQuery(f) === "";

/**
 * 一覧と絞り込み。件数が少ないので全件をブラウザに渡し、押した瞬間・入力した瞬間にその場で絞り込む。
 * URL も書き換えるので、絞り込んだ状態を共有・再読み込みできる。
 * JavaScript が動かない環境では、フォームの送信（GET）で同じ絞り込みになる。
 */
export function CatalogBrowser({
  items,
  eatenIds: eatenList,
  years,
  initialFilter,
}: {
  items: CatalogItem[];
  /** ログインしていなければ null */
  eatenIds: string[] | null;
  years: number[];
  initialFilter: CatalogFilter;
}) {
  const [filter, setFilter] = useState(initialFilter);
  const eatenIds = useMemo(() => (eatenList ? new Set(eatenList) : null), [eatenList]);
  const results = useMemo(() => filterCatalog(items, filter, eatenIds), [items, filter, eatenIds]);

  function update(patch: Partial<CatalogFilter>) {
    const next = { ...filter, ...patch };
    setFilter(next);
    // Next.js は replaceState をルーターに取り込むので、ページを読み直さずに URL だけが変わる
    window.history.replaceState(null, "", `${window.location.pathname}${toQuery(next)}`);
  }

  return (
    <div className="space-y-8">
      <form role="search" className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="q" className="sr-only">
            キーワード
          </label>
          <input
            id="q"
            name="q"
            type="search"
            value={filter.q}
            onChange={(e) => update({ q: e.target.value.slice(0, 100) })}
            placeholder="味やアソートの名前で探す（例: まっちゃ、缶）"
            autoComplete="off"
            className="w-full rounded-full border-[3px] border-blue bg-paper px-5 py-3 text-base text-ink transition-[border-color,box-shadow] placeholder:text-ink-soft focus:border-red focus:shadow-[0_0_0_5px_var(--red-tint)] focus-visible:outline-none"
          />
          {/* JavaScript が動かない環境用。動く環境では入力した時点で絞り込まれる */}
          <noscript>
            <button className="btn mt-2">さがす</button>
          </noscript>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Chips
            name="kind"
            legend="種類"
            value={filter.kind}
            options={[["all", "すべて"], ["flavor", "味"], ["assort", "アソート"]]}
            onChange={(v) => update({ kind: v as CatalogFilter["kind"] })}
          />
          <Chips
            name="sale"
            legend="販売"
            value={filter.sale}
            options={[["all", "すべて"], ["on", "販売中"], ["off", "終了"]]}
            onChange={(v) => update({ sale: v as CatalogFilter["sale"] })}
          />
          {eatenIds && (
            <Chips
              name="eaten"
              legend="記録"
              value={filter.eaten}
              options={[["all", "すべて"], ["yes", "食べた"], ["no", "まだ"]]}
              onChange={(v) => update({ eaten: v as CatalogFilter["eaten"] })}
            />
          )}
          <div className="flex items-center gap-2">
            <label htmlFor="year" className="text-xs font-bold text-blue">
              販売年
            </label>
            <select
              id="year"
              name="year"
              value={filter.year ? String(filter.year) : ""}
              onChange={(e) => update({ year: e.target.value ? Number(e.target.value) : null })}
              className="input w-auto py-1"
            >
              <option value="">すべて</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}年
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      <section aria-labelledby="results-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="results-heading" aria-live="polite" className="text-sm font-bold text-ink-soft">
            {results.length}件
            {results.length !== items.length && <span className="font-normal">（全{items.length}件中）</span>}
          </h2>
          {!isDefault(filter) && (
            <button
              type="button"
              onClick={() => update(DEFAULT_FILTER)}
              className="text-sm font-bold text-ink-soft underline underline-offset-4 hover:text-red"
            >
              条件をクリア
            </button>
          )}
        </div>
        {results.length === 0 ? (
          <div className="card space-y-3 p-6 text-sm">
            <p>条件に合うものがありません。キーワードを短くするか、絞り込みを外してください。</p>
            <button type="button" onClick={() => update(DEFAULT_FILTER)} className="btn-ghost">
              絞り込みを外す
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-12 pt-10 sm:grid-cols-3 lg:grid-cols-4">
            {results.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="min-w-0">
                <ItemTile item={item} eaten={eatenIds ? isEaten(item, eatenIds) : null} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Chips({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="flex items-center gap-1.5">
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden className="mr-1 text-xs font-bold text-blue">
        {legend}
      </span>
      {options.map(([v, text]) => (
        <label key={v} className="chip">
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            onChange={() => onChange(v)}
            className="sr-only"
          />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

/** 一覧のタイル。ビスケットがラベルの上からはみ出す */
function ItemTile({ item, eaten }: { item: CatalogItem; eaten: boolean | null }) {
  const href = item.kind === "flavor" ? `/flavors/${item.slug}` : `/assorts/${item.slug}`;
  const first = item.releases.find((r) => r.started_on);
  return (
    <Link
      href={href}
      className="group relative flex h-full flex-col items-center rounded-2xl bg-paper px-3 pb-4 text-center outline-offset-4 transition-[background-color,transform] duration-150 hover:bg-cream active:scale-[0.97]"
    >
      <div className="relative -mt-10 mb-2">
        <Swatch
          name={item.name}
          color={item.color}
          imagePath={item.image_path}
          kind={item.kind}
          size={92}
          className="drop-shadow-[0_4px_0_rgba(35,51,61,0.12)] transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-6"
        />
        {eaten && (
          <span className="absolute -top-1 -right-3 grid size-12 rotate-12 place-items-center rounded-full border-2 border-red bg-paper/85 text-[11px] leading-none font-bold text-red">
            たべた
          </span>
        )}
      </div>
      <p className="text-base leading-snug font-bold">{shortName(item.name)}</p>
      <p className="mt-1 text-xs text-ink-soft">
        {first ? `${formatPartialDate(first.started_on, first.started_precision, first.started_confidence)}に登場` : "発売時期は調査中"}
      </p>
      <p className="mt-2 flex flex-wrap justify-center gap-1">
        {item.kind === "assort" && <span className="tag bg-blue-tint text-blue">アソート</span>}
        {item.assort_only && <span className="tag bg-blue-tint text-blue">アソート限定の味</span>}
        {item.onSale && <span className="tag bg-red text-on-red">販売中</span>}
      </p>
    </Link>
  );
}
