import { useEffect, useState } from 'react';

export function useAsync(load, deps) {
  const [state, setState] = useState({ loading: true, error: null, result: null });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    load()
      .then((result) => alive && setState({ loading: false, error: null, result }))
      .catch((error) => alive && setState({ loading: false, error, result: null }));
    return () => {
      alive = false;
    };
  }, [...deps, retry]);

  return { ...state, reload: () => setRetry((n) => n + 1) };
}
