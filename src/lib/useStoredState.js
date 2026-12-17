import { useEffect, useState } from 'react';

// localStorage에 저장되는 상태. 못 쓰면 기본값
export function useStoredState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 저장 못 해도 넘어간다
    }
  }, [key, value]);

  return [value, setValue];
}
