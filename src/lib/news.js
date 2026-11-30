import { classify } from './classify';
import { allGames } from './games';

// 기사마다 분류를 붙인다. Gemini가 오늘 분류한 기사는 그 결과를, 그 뒤에 올라온 기사는 학습한 모델을 쓴다.
export const withCategory = (items, digest) =>
  items.map((item) => ({
    ...item,
    category: digest?.categories?.[item.id] ?? classify(item.title),
  }));

// 게임마다 제목에서 찾을 이름: 한국어·영어 제목과 줄임말(games.json 의 aliases)
// "롤", "와우" 같은 짧은 이름은 "컨트롤", "와우!"에도 들어 있으므로 앞뒤가 다른 글자로 이어지지 않을 때만 찾는다
// (뒤에 붙는 조사 은·는·이·가·의·을·를·도·에·와·과·로는 허용)
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toMatcher = (key) => {
  if (key.length > 3) return (text) => text.includes(key);
  const re = new RegExp(`(?<![가-힣a-z0-9])${escape(key)}(?![a-z0-9]|[가-힣](?<![은는이가의을를도에와과로]))`);
  return (text) => re.test(text);
};

const names = allGames.map((g) => ({
  game: g,
  keys: [g.title, g.titleEn, ...(g.aliases ?? [])].map((key) => toMatcher(key.toLowerCase())),
}));

// 기사 목록에서 이 게임 이름이 제목에 나오는 기사만 고른다
export const articlesAbout = (game, items) =>
  items.filter((item) => relatedGames(item.title).some((g) => g.id === game.id));

// 제목에 이름이 나오는 추천 게임 (예: "원신 6.3 업데이트" → 원신).
// "명일방주: 엔드필드"처럼 다른 게임 이름을 품은 제목이 걸리면 짧은 쪽(명일방주)은 뺀다.
export function relatedGames(title) {
  const text = title.toLowerCase();
  const found = names.filter(({ keys }) => keys.some((match) => match(text))).map(({ game }) => game);
  return found.filter((g) => !found.some((other) => other !== g && other.title.includes(g.title)));
}
