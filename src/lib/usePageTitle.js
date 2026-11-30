import { useEffect } from 'react';

// 브라우저 탭 제목을 페이지마다 바꾼다
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | GamePick` : 'GamePick - 게임 정보·할인·소식';
  }, [title]);
}
