import { BiscuitArt } from "./swatch";

/** サーバーエラー時の案内。error.tsx と global-error.tsx で共有する */
export function ErrorMessage({ digest, onRetry }: { digest?: string; onRetry: () => void }) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center py-12 text-center">
      {/* 割れたビスケット: 1枚を少し離して2つに見せる */}
      <div aria-hidden className="relative h-[120px] w-[150px]">
        <div className="absolute top-0 left-0 -rotate-12" style={{ clipPath: "polygon(0 0, 58% 0, 44% 100%, 0 100%)" }}>
          <BiscuitArt size={120} />
        </div>
        <div className="absolute top-2 left-6 rotate-12" style={{ clipPath: "polygon(58% 0, 100% 0, 100% 100%, 44% 100%)" }}>
          <BiscuitArt size={120} />
        </div>
      </div>
      <h1 className="display mt-6 text-3xl">
        <span className="inline-block">データを</span>
        <span className="inline-block">読み込めませんでした</span>
      </h1>
      <p className="mt-4 text-left">
        データベースに接続できなかったため、ページを表示できませんでした。しばらく待ってから、もう一度読み込んでください。
      </p>
      <p className="mt-2 text-left text-sm text-ink-soft">
        何度試しても表示されない場合は、管理者がデータベースの状態を確認する必要があります。
      </p>
      <button type="button" onClick={onRetry} className="btn mt-8">
        もう一度読み込む
      </button>
      {digest && <p className="mt-6 text-xs text-ink-soft">エラー番号: {digest}</p>}
    </section>
  );
}
