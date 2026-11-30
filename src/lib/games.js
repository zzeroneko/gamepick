import games from '../data/games.json';

export const allGames = games;

export const steamGames = games.filter((g) => g.steamAppId);

export const steamIds = steamGames.map((g) => g.steamAppId);

export const findGame = (id) => games.find((g) => g.id === id);

export const gameByAppId = (appid) => games.find((g) => g.steamAppId === appid);

export const genres = [...new Set(games.map((g) => g.genre))].sort((a, b) => a.localeCompare(b, 'ko'));

// 출시 예정 기대작 (출시가 가까운 순)
// 달이 정해지지 않은 "2027"은 그해 맨 뒤로 보낸다
const releaseKey = (g) => (g.released.length === 4 ? `${g.released}-13` : g.released);
export const upcomingGames = games
  .filter((g) => g.upcoming)
  .sort((a, b) => releaseKey(a).localeCompare(releaseKey(b)));

export const platforms = ['PC', '모바일', '콘솔'];

// 검색에 쓰는 글: 한글·영어 제목, 줄임말, 개발사
const searchText = (g) =>
  `${g.title} ${g.titleEn} ${(g.aliases ?? []).join(' ')} ${g.developer}`.toLowerCase();

// 머리글 검색 칸에 보여 줄 게임. 이름이 검색어로 시작하는 게임을 앞에 둔다
export function searchGames(query, limit = 6) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts = (g) =>
    [g.title, g.titleEn, ...(g.aliases ?? [])].some((name) => name.toLowerCase().startsWith(q));
  return games
    .filter((g) => searchText(g).includes(q))
    .sort((a, b) => starts(b) - starts(a))
    .slice(0, limit);
}

// 검색어·플랫폼·장르로 목록을 거르고 정렬한다
export function filterGames(list, { query = '', platform = '', genre = '', status = '', sort = 'new' }) {
  const q = query.trim().toLowerCase();
  const result = list.filter((g) => {
    if (q && !searchText(g).includes(q)) return false;
    if (platform && !g.platforms.includes(platform)) return false;
    if (genre && g.genre !== genre) return false;
    if (status === 'out' && g.upcoming) return false;
    if (status === 'upcoming' && !g.upcoming) return false;
    return true;
  });
  if (sort === 'new') result.sort((a, b) => releaseKey(b).localeCompare(releaseKey(a)));
  if (sort === 'old') result.sort((a, b) => releaseKey(a).localeCompare(releaseKey(b)));
  if (sort === 'name') result.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return result;
}
