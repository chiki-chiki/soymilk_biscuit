import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DataNotice } from "@/components/data-notice";
import { BiscuitArt, MiniBiscuit } from "@/components/swatch";
import { getMyLogs } from "@/lib/auth";
import { getCatalog, summarizeCatalog, type CatalogItem } from "@/lib/catalog";
import { parseFilter } from "@/lib/filter";
import { CatalogBrowser } from "./catalog-browser";

export default function Home(props: PageProps<"/">) {
  return (
    <div className="space-y-10">
      <Hero />
      <DataNotice />
      <Suspense fallback={<p className="text-sm text-ink-soft">読み込んでいます…</p>}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

/** 袋の表のような見出し。2段ずらしの大きな文字、ビスケット、隅の斜めの帯 */
function Hero() {
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-paper/70 px-5 pt-7 pb-16 sm:px-10 sm:pt-9 sm:pb-10">
      <h1 className="display text-[clamp(2.5rem,9vw,4.75rem)] leading-[1.05]">
        <span className="block">豆乳ビスケット</span>
        <span className="block pl-[1.4em]">図鑑</span>
      </h1>
      <p className="mt-4 max-w-[34em] text-sm sm:text-base">
        カルディの豆乳ビスケットの、味とアソートを記録しています。いつ出たか、いくらで何枚入りだったか、どのアソートに入っていたかを調べられます。
      </p>
      <BiscuitArt
        burst
        size={160}
        className="pop-in pointer-events-none absolute top-8 right-8 hidden -rotate-6 md:block lg:right-16"
      />
      {/* 袋の右下の「10まい入り」のような斜めの帯 */}
      <Suspense>
        <CountBadge />
      </Suspense>
    </section>
  );
}

/** 収録数の帯。ビルド時に DB を読まないよう、アクセス時に数える */
async function CountBadge() {
  await connection();
  const { flavors, assorts } = await getCatalog();
  return (
    <p
      className="absolute right-[-52px] bottom-[22px] w-[200px] -rotate-45 bg-blue py-1.5 text-center text-sm font-bold tracking-wider text-paper"
      title={`味 ${flavors.length}種類とアソート ${assorts.length}種類`}
    >
      {flavors.length + assorts.length}しゅるい
    </p>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const filter = parseFilter(await searchParams);
  const [catalog, logs] = await Promise.all([getCatalog(), getMyLogs()]);
  const items = summarizeCatalog(catalog);
  const eatenIds = logs ? [...logs.values()].filter((l) => l.eaten).map((l) => l.flavor_id) : null;
  const years = [...new Set(items.flatMap((i) => i.years))].sort((a, b) => b - a);

  return (
    <div className="space-y-8">
      {eatenIds && <StampCard items={items} eatenIds={new Set(eatenIds)} />}
      <CatalogBrowser items={items} eatenIds={eatenIds} years={years} initialFilter={filter} />
    </div>
  );
}

/** 食べた味の数だけビスケットに焼き色が付くスタンプカード */
function StampCard({ items, eatenIds }: { items: CatalogItem[]; eatenIds: Set<string> }) {
  const flavors = items.filter((i) => i.kind === "flavor");
  const eaten = flavors.filter((f) => eatenIds.has(f.id)).length;
  return (
    <section aria-labelledby="stamp-heading" className="card p-5">
      <h2 id="stamp-heading" className="font-bold">
        食べた味 <span className="display text-2xl">{eaten}</span>
        <span className="text-ink-soft"> / {flavors.length}種</span>
      </h2>
      <ul className="mt-3 flex flex-wrap gap-1">
        {flavors.map((f) => (
          <li key={f.id}>
            <Link href={`/flavors/${f.slug}`} className="block rounded-full hover:scale-125">
              <MiniBiscuit eaten={eatenIds.has(f.id)} title={`${f.name}（${eatenIds.has(f.id) ? "食べた" : "まだ"}）`} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
