import { useState } from 'react';
import { ArticleCard, NewsCard } from '../components/Cards';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchGameNews, fetchNews } from '../lib/api';
import { gameByAppId, steamGames, steamIds } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

function GameNews() {
  const news = useAsync(fetchGameNews, []);
  return (
    <>
      {news.loading && <Loading rows={6} />}
      {news.error && <ErrorBox onRetry={news.reload} />}
      {news.result && (
        <>
          {news.result.offline && <OfflineNote savedAt={news.result.savedAt} />}
          <div className="article-list">
            {news.result.data.map((item) => (
              <ArticleCard key={item.id} item={item} />
            ))}
          </div>
          <p className="hint">기사 출처: 게임메카</p>
        </>
      )}
    </>
  );
}

function Announcements() {
  const [selected, setSelected] = useState(null);
  const news = useAsync(() => fetchNews(steamIds, 4), []);
  const items = (news.result?.data ?? []).filter((item) => !selected || item.appid === selected);

  return (
    <>
      <fieldset className="chips chips-wrap">
        <legend className="sr-only">게임 고르기</legend>
        <label className="chip">
          <input
            type="radio"
            name="news-game"
            checked={selected === null}
            onChange={() => setSelected(null)}
          />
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
            공지 {items.length}개
          </p>
          {items.length === 0 ? (
            <Empty>아직 올라온 공지가 없습니다.</Empty>
          ) : (
            <div className="news-list">
              {items.map((item) => (
                <NewsCard key={item.id} item={item} gameName={gameByAppId(item.appid)?.title} />
              ))}
            </div>
          )}
          <p className="hint">게임사가 Steam에 올린 공지입니다. 한국어 공지가 없으면 영문으로 보여 줍니다.</p>
        </>
      )}
    </>
  );
}

const TABS = [
  { key: 'news', label: '게임 뉴스' },
  { key: 'notice', label: '추천 게임 공지' },
];

export default function News() {
  usePageTitle('소식');
  const [tab, setTab] = useState('news');

  // 좌우 방향키로 탭을 옮긴다
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = tab === 'news' ? 'notice' : 'news';
    setTab(next);
    document.getElementById(`news-tab-${next}`)?.focus();
  };

  return (
    <>
      <div className="page-head">
        <h1>소식</h1>
        <p>국내 게임 뉴스와 추천 게임의 공식 공지</p>
      </div>

      <div className="tabs" role="tablist" aria-label="소식 종류">
        {TABS.map((t) => (
          <button
            key={t.key}
            id={`news-tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            aria-controls="news-panel"
            tabIndex={tab === t.key ? 0 : -1}
            onClick={() => setTab(t.key)}
            onKeyDown={onKeyDown}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="news-panel" role="tabpanel" aria-labelledby={`news-tab-${tab}`}>
        {tab === 'news' ? <GameNews /> : <Announcements />}
      </div>
    </>
  );
}
