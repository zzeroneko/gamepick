import { useEffect, useState } from 'react';

const KEY = 'gamepick:theme';

const systemTheme = () =>
  window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';

// 고른 적이 없으면 기기 설정을 따른다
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
      // 저장 못 해도 넘어간다
    }
  };

  return [theme, toggleTheme];
}
