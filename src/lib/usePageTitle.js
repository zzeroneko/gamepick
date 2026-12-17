import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | GamePick` : 'GamePick - 게임 정보·할인·소식';
  }, [title]);
}
