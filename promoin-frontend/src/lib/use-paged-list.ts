import { useEffect, useState } from "react";
import type { Page } from "../api/client";

/** Daftar ber-halaman dengan tombol "Muat lebih banyak". Kembali ke halaman 1 saat `key` berubah. */
export function usePagedList<T>(fetchPage: (page: number) => Promise<Page<T>>, key: string) {
  const [state, setState] = useState<{ key: string; page: number; items: T[]; total: number }>({ key, page: 1, items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [retry, setRetry] = useState(0);

  const page = state.key === key ? state.page : 1;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    fetchPage(page)
      .then((res) => {
        if (!active) return;
        setState((s) => ({
          key,
          page,
          items: page === 1 || s.key !== key ? res.data : [...s.items, ...res.data],
          total: res.meta.total,
        }));
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, page, retry]);

  const items = state.key === key ? state.items : [];
  return {
    items,
    total: state.key === key ? state.total : 0,
    page,
    loading,
    error,
    hasMore: !loading && items.length < state.total,
    loadMore: () => setState((s) => ({ ...s, page: s.page + 1 })),
    retry: () => setRetry((r) => r + 1),
  };
}
