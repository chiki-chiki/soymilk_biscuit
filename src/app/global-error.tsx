"use client";

import { useEffect } from "react";
import { ErrorMessage } from "@/components/error-message";
import "./globals.css";

/** ルートのレイアウト自体が失敗したときの最後の画面。レイアウトの代わりに html と body を出す */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  return (
    <html lang="ja">
      <body className="min-h-full px-4">
        <title>読み込めませんでした | 豆乳ビスケット図鑑</title>
        <ErrorMessage digest={digest} onRetry={retry} />
      </body>
    </html>
  );
}
