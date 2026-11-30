import { useState } from 'react';
import { NewsCard } from '../components/Cards';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchNews } from '../lib/api';
import { gameByAppId, steamGames, steamIds } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

export default function News() {
  usePageTitle('소식');
  const [selected, setSelected] = useState(null);
  const news = useAsync(() => fetchNews(steamIds, 4), []);

  const items = (news.result?.data ?? []).filter((item) => !selected || item.appid === selected);

  return (
    <>
      <div className="page-head">
        <h1>소식</h1>
        <p>추천 게임의 공지·업데이트·이벤트 (Steam 공지 기준)</p>
      </div>

      <fieldset className="chips chips-wrap">
        <legend className="sr-only">게임 고르기</legend>
        <label className="chip">
          <input type="radio" name="news-game" checked={selected === null} onChange={() => setSelected(null)} />
          <span>전체</span>
        </label>
        {steamGames.map((g) => (
          <label key={g.id} className="chip">
            <input
              type="radio"
              name="news-game"
              checked={selected === g.steamAppId}
              onChange={() => setSelected(g.steamAppId)}
            />
            <span>{g.title}</span>
          </label>
        ))}
      </fieldset>

      {news.loading && <Loading rows={4} />}
      {news.error && <ErrorBox onRetry={news.reload} />}
      {news.result && (
        <>
          {news.result.offline && <OfflineNote savedAt={news.result.savedAt} />}
          <p className="result-count" aria-live="polite">
            소식 {items.length}개
          </p>
          {items.length === 0 ? (
            <Empty>아직 올라온 소식이 없습니다.</Empty>
          ) : (
            <div className="news-list">
              {items.map((item) => (
                <NewsCard key={item.id} item={item} gameName={gameByAppId(item.appid)?.title} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
