import { useSearchParams } from 'react-router';
import { ArticleCard, NewsCard } from '../components/Cards';
import Tabs from '../components/Tabs';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchDigest, fetchGameNews, fetchNews } from '../lib/api';
import { LABELS, modelInfo } from '../lib/classify';
import { gameByAppId, steamGames } from '../lib/games';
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
  const list = withCategory(news.result?.data ?? [], digest.result);
  const items = list.filter((a) => !kind || a.category === kind);

  return (
    <>
      <fieldset className="chips chips-scroll">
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
          <p className="hint">
            기사 출처: 게임메카. 분류는 Gemini와 기사 제목 {modelInfo.samples}개로 학습한 모델이 합니다.
          </p>
        </>
      )}
    </>
  );
}

// 공지를 받을 게임은 사용자가 고르고 브라우저에 저장한다 (처음에는 홈 인기 게임만)
const DEFAULT_NOTICE_IDS = steamGames.filter((g) => g.featured).map((g) => g.steamAppId);

function Announcements() {
  const [picked, setPicked] = useStoredState('gamepick:notice-games-v2', DEFAULT_NOTICE_IDS);
  const ids = steamGames.map((g) => g.steamAppId).filter((id) => picked.includes(id));
  const key = ids.join(',');
  const news = useAsync(() => (ids.length ? fetchNews(ids, 4) : Promise.resolve(null)), [key]);
  const items = news.result?.data ?? [];

  const toggle = (id) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <>
      <details className="picker">
        <summary>공지를 받을 게임 {ids.length}개</summary>
        <fieldset className="chips">
          <legend className="sr-only">공지를 받을 게임</legend>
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
      </details>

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
          <p className="hint">Steam 공지입니다. 고른 게임은 이 브라우저에 저장됩니다.</p>
        </>
      )}
    </>
  );
}

const TABS = [
  { key: 'news', label: '게임 뉴스' },
  { key: 'notice', label: '게임 공지' },
];

export default function News() {
  usePageTitle('소식');
  // 탭을 주소(?tab=notice)에 담아, 공지를 보고 뒤로 가도 같은 탭으로 돌아오게 한다
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'notice' ? 'notice' : 'news';
  const setTab = (next) => setParams(next === 'news' ? {} : { tab: next }, { replace: true });

  return (
    <>
      <div className="page-head">
        <h1>소식</h1>
        <p>국내 게임 뉴스와 게임사 공식 공지</p>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="소식 종류" id="news">
        {tab === 'news' ? <GameNews /> : <Announcements />}
      </Tabs>
    </>
  );
}
