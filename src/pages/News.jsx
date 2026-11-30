import { useState } from 'react';
import { ArticleCard, NewsCard } from '../components/Cards';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchGameNews, fetchNews } from '../lib/api';
import { LABELS, modelInfo } from '../lib/classify';
import { gameByAppId, steamGames, steamIds } from '../lib/games';
import { isHidden, withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

const KINDS = ['R', 'U', 'S', 'E', 'I'];

function GameNews() {
  const news = useAsync(fetchGameNews, []);
  const [kind, setKind] = useState('');
  const [showAll, setShowAll] = useState(false);
  const list = withCategory(news.result?.data ?? []);
  const hidden = list.filter(isHidden).length;
  const items = list.filter((a) => (showAll || !isHidden(a)) && (!kind || a.category === kind));

  return (
    <>
      <fieldset className="chips chips-wrap">
        <legend className="sr-only">뉴스 분류</legend>
        {['', ...KINDS].map((k) => (
          <label key={k || 'all'} className="chip">
            <input type="radio" name="news-kind" checked={kind === k} onChange={() => setKind(k)} />
            <span>{k ? LABELS[k] : '전체'}</span>
          </label>
        ))}
      </fieldset>

      {news.loading && <Loading rows={6} />}
      {news.error && <ErrorBox onRetry={news.reload} />}
      {news.result && (
        <>
          {news.result.offline && <OfflineNote savedAt={news.result.savedAt} />}
          <p className="result-count" aria-live="polite">
            기사 {items.length}개
          </p>
          {items.length === 0 ? (
            <Empty>이 분류의 기사가 없습니다.</Empty>
          ) : (
            <div className="article-list">
              {items.map((item) => (
                <ArticleCard key={item.id} item={item} category={item.category} />
              ))}
            </div>
          )}
          <div className="filter-note">
            <p className="hint">
              분류는 GamePick이 기사 제목 {modelInfo.samples}개로 직접 학습시킨 모델이 정합니다. 게임과
              거리가 먼 기사({hidden}개)는 숨겼습니다. 기사 출처: 게임메카
            </p>
            {hidden > 0 && (
              <label className="check">
                <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
                숨긴 기사도 보기
              </label>
            )}
          </div>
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
          <p className="hint">게임사가 Steam에 올린 공지입니다. 한국어 공지가 있으면 한국어로, 없으면 영문으로 보여 주고, 핫픽스·점검 연장 같은 짧은 알림은 뺐습니다.</p>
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
