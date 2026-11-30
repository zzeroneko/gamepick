import { useEffect, useState } from 'react';

// 브라우저에 저장되는 상태. 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서는 기본값으로 동작한다.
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
      // 저장하지 못해도 이번 방문 동안은 그대로 쓴다
    }
  }, [key, value]);

  return [value, setValue];
}
