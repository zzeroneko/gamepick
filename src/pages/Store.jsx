import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { DealRow, GameCard, SectionHead, SteamCard } from '../components/Cards';
import Shelf from '../components/Shelf';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import Tabs from '../components/Tabs';
import { fetchDeals, fetchFeatured, fetchPrices } from '../lib/api';
import { allGames, steamIds } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { useImages } from '../lib/useImages';
import { usePageTitle } from '../lib/usePageTitle';

const SORTS = [
  { value: 'relevance', label: '추천순' },
  { value: 'reviews', label: '평가 좋은 순' },
  { value: 'price', label: '가격 낮은 순' },
  { value: 'released', label: '최근 출시순' },
];

const PRICE_LIMITS = [
  { value: '', label: '전체' },
  { value: '5000', label: '5천 원 이하' },
  { value: '10000', label: '1만 원 이하' },
  { value: '20000', label: '2만 원 이하' },
];

function Deals() {
  const [sort, setSort] = useState('relevance');
  const [upper, setUpper] = useState('');
  const [title, setTitle] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);

  const picked = useAsync(() => fetchPrices(steamIds), []);
  const images = useImages();
  const deals = useAsync(() => fetchDeals({ sort, upper, title, page }), [sort, upper, title, page]);

  const pickedOnSale = allGames.filter(
    (g) => picked.result?.data?.[g.steamAppId]?.discount_percent > 0,
  );
  const pickedIds = new Set(steamIds.map(String));

  const search = (e) => {
    e.preventDefault();
    setTitle(keyword.trim());
    setPage(0);
  };

  return (
    <>
      {pickedOnSale.length > 0 && (
        <section className="section">
          <SectionHead title="추천 게임 중 할인" />
          <Shelf label="추천 게임 중 할인">
            {pickedOnSale.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                price={picked.result.data[g.steamAppId]}
                image={images[g.steamAppId]}
              />
            ))}
          </Shelf>
        </section>
      )}

      <section className="section" aria-labelledby="all-deals">
        <div className="section-head">
          <h2 id="all-deals">전체 할인</h2>
        </div>
        <form className="filters" role="search" aria-label="할인 검색" onSubmit={search}>
          <div className="field grow">
            <label htmlFor="deal-q">게임 이름</label>
            <div className="input-row">
              <input id="deal-q" type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
              <button type="submit" className="btn">
                검색
              </button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="deal-sort">정렬</label>
            <select
              id="deal-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="deal-upper">가격</label>
            <select
              id="deal-upper"
              value={upper}
              onChange={(e) => {
                setUpper(e.target.value);
                setPage(0);
              }}
            >
              {PRICE_LIMITS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </form>

        {deals.loading && !deals.result && <Loading rows={6} variant="rows" />}
        {deals.error && <ErrorBox onRetry={deals.reload} />}
        {deals.result && (
          // 다음 목록을 받는 동안에는 지금 목록을 흐리게 둔다
          <div className={deals.loading ? 'is-busy' : undefined} aria-busy={deals.loading}>
            {deals.result.offline && <OfflineNote savedAt={deals.result.savedAt} />}
            {deals.result.data.deals.length === 0 ? (
              <Empty>조건에 맞는 할인이 없습니다.</Empty>
            ) : (
              <ul className="deal-list">
                {deals.result.data.deals.map((d) => (
                  <DealRow key={d.id} deal={d} highlight={pickedIds.has(d.steamAppID)} />
                ))}
              </ul>
            )}
            <nav className="pager" aria-label="페이지">
              <button type="button" className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
                이전
              </button>
              <span>
                {page + 1} / {Math.max(deals.result.data.totalPages, 1)}
              </span>
              <button
                type="button"
                className="btn"
                disabled={page + 1 >= deals.result.data.totalPages}
                onClick={() => setPage(page + 1)}
              >
                다음
              </button>
            </nav>
          </div>
        )}
      </section>
    </>
  );
}

function SteamList({ tab }) {
  const featured = useAsync(fetchFeatured, []);
  if (featured.loading) return <Loading rows={8} />;
  if (featured.error) return <ErrorBox onRetry={featured.reload} />;
  const items = featured.result.data[tab] ?? [];
  return (
    <>
      <h2 className="sr-only">{TABS.find((t) => t.key === tab).label} 목록</h2>
      {featured.result.offline && <OfflineNote savedAt={featured.result.savedAt} />}
      {items.length === 0 ? (
        <Empty>표시할 게임이 없습니다.</Empty>
      ) : (
        <div className="grid">
          {items.map((item, i) => (
            <SteamCard key={item.id} item={item} rank={tab === 'topSellers' ? i + 1 : undefined} />
          ))}
        </div>
      )}
    </>
  );
}

const TABS = [
  { key: 'deals', label: '할인' },
  { key: 'newReleases', label: '신작' },
  { key: 'topSellers', label: '최고 판매' },
];

export default function Store() {
  usePageTitle('상점');
  // 탭을 주소(?tab=)에 담아 새로고침하거나 링크를 보내도 같은 탭이 열리게 한다
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'deals';
  const setTab = (next) => setParams(next === 'deals' ? {} : { tab: next }, { replace: true });

  return (
    <>
      <div className="page-head">
        <h1>상점</h1>
        <p>Steam 한국 상점 기준</p>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="목록 종류" id="store">
        {tab === 'deals' ? <Deals /> : <SteamList tab={tab} />}
      </Tabs>
    </>
  );
}
