import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { GameCard } from '../components/Cards';
import { Empty } from '../components/Status';
import { fetchPrices } from '../lib/api';
import { allGames, filterGames, genres, platforms, steamIds } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

export default function Games() {
  usePageTitle('게임');
  // 필터 값은 주소(?q=...)에 둔다
  const [params, setParams] = useSearchParams();
  // 검색어는 따로 들고 있어야 한글 조합이 깨지지 않는다
  const urlQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const inputRef = useRef(null);
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setQuery(urlQuery);
  }, [urlQuery]);
  const filters = {
    query,
    platform: params.get('platform') ?? '',
    genre: params.get('genre') ?? '',
    status: params.get('status') ?? '',
    sort: params.get('sort') ?? 'new',
  };
  const prices = useAsync(() => fetchPrices(steamIds), []);
  const list = filterGames(allGames, filters);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <div className="page-head">
        <h1>게임</h1>
        <p>GamePick이 고른 게임 {allGames.length}개</p>
      </div>

      <form className="filters" role="search" aria-label="게임 목록 필터" onSubmit={(e) => e.preventDefault()}>
        <div className="field grow">
          <label htmlFor="game-q">검색</label>
          <input
            id="game-q"
            type="search"
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              update('q', e.target.value);
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="game-genre">장르</label>
          <select id="game-genre" value={filters.genre} onChange={(e) => update('genre', e.target.value)}>
            <option value="">전체</option>
            {genres.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="game-status">출시</label>
          <select id="game-status" value={filters.status} onChange={(e) => update('status', e.target.value)}>
            <option value="">전체</option>
            <option value="out">출시됨</option>
            <option value="upcoming">출시 예정</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="game-sort">정렬</label>
          <select id="game-sort" value={filters.sort} onChange={(e) => update('sort', e.target.value)}>
            <option value="new">최신순</option>
            <option value="old">오래된 순</option>
            <option value="name">이름순</option>
          </select>
        </div>
        <fieldset className="chips chips-scroll">
          <legend>플랫폼</legend>
          {['', ...platforms].map((p) => (
            <label key={p || 'all'} className="chip">
              <input
                type="radio"
                name="platform"
                value={p}
                checked={filters.platform === p}
                onChange={() => update('platform', p)}
              />
              <span>{p || '전체'}</span>
            </label>
          ))}
        </fieldset>
      </form>

      <h2 className="sr-only">게임 목록</h2>
      <p className="result-count" aria-live="polite">
        {list.length}개 게임
      </p>
      {list.length === 0 ? (
        <Empty>조건에 맞는 게임이 없습니다.</Empty>
      ) : (
        <div className="grid">
          {list.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              price={prices.result?.data?.[g.steamAppId]}
            />
          ))}
        </div>
      )}
    </>
  );
}
