import { useEffect, useState } from 'react';

const KEY = 'gamepick:theme';

const systemTheme = () =>
  window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';

// 밝은·어두운 테마. 고른 적이 없으면 기기 설정을 따르고, 고르면 브라우저에 저장한다.
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || systemTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // 저장하지 못해도 이번 방문 동안은 바뀐 테마로 보여 준다
    }
  };

  return [theme, toggleTheme];
}
