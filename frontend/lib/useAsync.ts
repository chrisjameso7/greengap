"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface AsyncState<T> {
  /** Data for the current key, once loaded. */
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  /** Last successful data, even if a newer request is in flight (avoids flashing). */
  latest: T | undefined;
  reload: () => void;
}

/**
 * Runs `fn` whenever `key` changes (or on reload) and tracks loading / error / data.
 * Loading is derived from whether the settled result matches the current request,
 * so no state is set synchronously inside the effect.
 */
export function useAsync<T>(key: string, fn: () => Promise<T>): AsyncState<T> {
  const [nonce, setNonce] = useState(0);
  const reqKey = `${key}#${nonce}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: Error }>({ key: "" });
  const [latest, setLatest] = useState<T | undefined>(undefined);
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    let alive = true;
    fnRef.current().then(
      (data) => {
        if (!alive) return;
        setResult({ key: reqKey, data });
        setLatest(data);
      },
      (err: unknown) => {
        if (!alive) return;
        setResult({ key: reqKey, error: err instanceof Error ? err : new Error(String(err)) });
      },
    );
    return () => {
      alive = false;
    };
  }, [reqKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const settled = result.key === reqKey;
  return {
    data: settled ? result.data : undefined,
    error: settled ? result.error : undefined,
    loading: !settled,
    latest,
    reload,
  };
}
