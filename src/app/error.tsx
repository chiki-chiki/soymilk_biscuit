"use client";

import { useEffect } from "react";
import { ErrorMessage } from "@/components/error-message";

/** ページの表示中に起きたエラー（データベースの停止など）。ヘッダーとフッターは残る */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  return <ErrorMessage digest={digest} onRetry={retry} />;
}
