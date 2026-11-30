import games from '../data/games.json';

export const allGames = games;

export const steamGames = games.filter((g) => g.steamAppId);

export const steamIds = steamGames.map((g) => g.steamAppId);

export const findGame = (id) => games.find((g) => g.id === id);

export const gameByAppId = (appid) => games.find((g) => g.steamAppId === appid);

export const genres = [...new Set(games.map((g) => g.genre))];

export const platforms = ['PC', '모바일', '콘솔'];

// 검색어·플랫폼·장르로 목록을 거르고 정렬한다
export function filterGames(list, { query = '', platform = '', genre = '', sort = 'new' }) {
  const q = query.trim().toLowerCase();
  const result = list.filter((g) => {
    if (q && !`${g.title} ${g.titleEn} ${g.developer}`.toLowerCase().includes(q)) return false;
    if (platform && !g.platforms.includes(platform)) return false;
    if (genre && g.genre !== genre) return false;
    return true;
  });
  if (sort === 'new') result.sort((a, b) => b.released.localeCompare(a.released));
  if (sort === 'old') result.sort((a, b) => a.released.localeCompare(b.released));
  if (sort === 'name') result.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return result;
}
