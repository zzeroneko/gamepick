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

// 검색어·플랫폼·장르로 목록을 거르고 정렬한다
export function filterGames(list, { query = '', platform = '', genre = '', status = '', sort = 'new' }) {
  const q = query.trim().toLowerCase();
  const result = list.filter((g) => {
    if (q && !`${g.title} ${g.titleEn} ${g.developer}`.toLowerCase().includes(q)) return false;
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
