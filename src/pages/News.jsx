import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ArticleCard, NewsCard } from '../components/Cards';
import { IssueBox } from '../components/Digest';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchDigest, fetchGameNews, fetchNews } from '../lib/api';
import { LABELS, modelInfo } from '../lib/classify';
import { gameByAppId, steamGames, steamIds } from '../lib/games';
import { withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { useStoredState } from '../lib/useStoredState';
import { usePageTitle } from '../lib/usePageTitle';

const KINDS = ['R', 'U', 'S', 'E', 'I', 'X'];

function GameNews() {
  const news = useAsync(fetchGameNews, []);
  // 분류도 주소에 담아 기사에서 돌아왔을 때 그대로 둔다
  const [params, setParams] = useSearchParams();
  const kind = KINDS.includes(params.get('kind')) ? params.get('kind') : '';
  const setKind = (k) => setParams(k ? { kind: k } : {}, { replace: true });
  const digest = useAsync(fetchDigest, []);
  const [showHidden, setShowHidden] = useState(false);
  const list = withCategory(news.result?.data ?? [], digest.result);
  // 걸러낸 기사는 분류와 상관없이 목록 아래에 따로 모아 보여 준다
  const hidden = list.filter((a) => a.hidden);
  const items = list.filter((a) => !a.hidden && (!kind || a.category === kind));

  return (
    <>
      <IssueBox digest={digest.result} />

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
          {hidden.length > 0 && (
            <button
              type="button"
              className="btn"
              aria-expanded={showHidden}
              aria-controls="hidden-articles"
              onClick={() => setShowHidden((v) => !v)}
            >
              {showHidden ? '걸러낸 기사 다시 숨기기' : `걸러낸 기사 ${hidden.length}개 보기`}
            </button>
          )}
          {showHidden && hidden.length > 0 && (
            <section id="hidden-articles" className="section" aria-labelledby="hidden-title">
              <h2 id="hidden-title">걸러낸 기사</h2>
              <div className="article-list">
                {hidden.map((item) => (
                  <ArticleCard key={item.id} item={item} category={item.category} />
                ))}
              </div>
            </section>
          )}
          <p className="hint">
            분류와 거르기는 하루 한 번 Gemini가 정하고(실적·채용 같은 기사만 거름), 그 뒤에 올라온 기사는 GamePick이
            기사 제목 {modelInfo.samples}개로 직접 학습시킨 모델이 분류합니다. 기사 출처: 게임메카
          </p>
        </>
      )}
    </>
  );
}

// 공지를 받을 게임은 사용자가 고르고 브라우저에 저장한다 (처음에는 전부)
function Announcements() {
  const [picked, setPicked] = useStoredState('gamepick:notice-games', steamIds);
  const ids = steamIds.filter((id) => picked.includes(id));
  const key = ids.join(',');
  const news = useAsync(() => (ids.length ? fetchNews(ids, 4) : Promise.resolve(null)), [key]);
  const items = news.result?.data ?? [];

  const toggle = (id) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <>
      <fieldset className="chips chips-wrap">
        <legend>공지를 받을 게임</legend>
        {steamGames.map((g) => (
          <label key={g.id} className="chip">
            <input
              type="checkbox"
              checked={picked.includes(g.steamAppId)}
              onChange={() => toggle(g.steamAppId)}
            />
            <span>{g.title}</span>
          </label>
        ))}
      </fieldset>

      {ids.length === 0 && <Empty>공지를 받을 게임을 하나 이상 골라 주세요.</Empty>}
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
          <p className="hint">
            게임사가 Steam에 올린 공지입니다. 고른 게임은 이 브라우저에 저장됩니다. 한국어 공지가 없으면 영문으로
            보여 주고, 핫픽스·점검 연장 같은 짧은 알림은 뺐습니다.
          </p>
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
  // 탭을 주소(?tab=notice)에 담아, 공지를 보고 뒤로 가도 같은 탭으로 돌아오게 한다
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'notice' ? 'notice' : 'news';
  const setTab = (next) => setParams(next === 'news' ? {} : { tab: next }, { replace: true });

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
