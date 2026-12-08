import Link from "next/link";

/**
 * 掲載情報が調査中であることの但し書き。お菓子の袋の「※写真はイメージです。」のような注意表示の形にする。
 * compact は詳細ページの販売記録の下に置く短い版。
 */
export function DataNotice({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-ink-soft">
        ※ 発売時期の「頃」は推定です。「出典なし」は裏付けとなる記事が見つかっていない記録です。
      </p>
    );
  }
  return (
    <aside aria-label="掲載情報について" className="flex gap-2 text-sm text-ink-soft">
      <span aria-hidden className="font-bold text-red">
        ※
      </span>
      <div className="space-y-1">
        <p>掲載している情報は、ネット上の記事や投稿をもとに調べている途中のものです。</p>
        <p>発売時期の「頃」は推定で、裏付けとなる記事が見つかっていない記録には「出典なし」と表示しています。</p>
        <p>
          間違いや、ここにない情報を知っていたら、
          <Link href="/feedback?kind=correction" className="link">
            情報フォーム
          </Link>
          から教えてください。
        </p>
      </div>
    </aside>
  );
}
