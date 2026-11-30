import { fetchImages } from './api';
import { steamIds } from './games';
import { useAsync } from './useAsync';

// 추천 게임들의 Steam 헤더 이미지 주소 { appid: url }
export function useImages() {
  const images = useAsync(() => fetchImages(steamIds), []);
  return images.result?.data ?? {};
}
