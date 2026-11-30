import { classify } from './classify';
import { allGames } from './games';

// 기사마다 분류를 붙인다. 분류 X(기타)는 게임 소식과 거리가 멀어 기본으로 숨긴다.
export const withCategory = (items) => items.map((item) => ({ ...item, category: classify(item.title) }));

export const isHidden = (item) => item.category === 'X';

// 게임마다 제목에서 찾을 이름: 한국어·영어 제목과 줄임말(games.json 의 aliases)
const names = allGames.map((g) => ({
  game: g,
  keys: [g.title, g.titleEn, ...(g.aliases ?? [])].map((key) => key.toLowerCase()),
}));

// 제목에 이름이 나오는 추천 게임 (예: "원신 6.3 업데이트" → 원신).
// "명일방주: 엔드필드"처럼 다른 게임 이름을 품은 제목이 걸리면 짧은 쪽(명일방주)은 뺀다.
export function relatedGames(title) {
  const text = title.toLowerCase();
  const found = names.filter(({ keys }) => keys.some((key) => text.includes(key))).map(({ game }) => game);
  return found.filter((g) => !found.some((other) => other !== g && other.title.includes(g.title)));
}
