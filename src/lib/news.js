import { classify } from './classify';
import { allGames } from './games';

// Gemini가 분류한 기사는 그 결과를, 나머지는 학습한 모델을 쓴다
export const withCategory = (items, digest) =>
  items.map((item) => ({
    ...item,
    category: digest?.categories?.[item.id] ?? classify(item.title),
  }));

// "롤"은 "컨트롤"에도 들어 있어서 앞뒤가 다른 글자로 이어지지 않을 때만 찾는다
// 뒤에 붙는 조사는 허용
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

export const articlesAbout = (game, items) =>
  items.filter((item) => relatedGames(item.title).some((g) => g.id === game.id));

// 제목에 이름이 나오는 추천 게임
// "명일방주: 엔드필드"가 걸리면 명일방주는 뺀다
export function relatedGames(title) {
  const text = title.toLowerCase();
  const found = names.filter(({ keys }) => keys.some((match) => match(text))).map(({ game }) => game);
  return found.filter((g) => !found.some((other) => other !== g && other.title.includes(g.title)));
}
