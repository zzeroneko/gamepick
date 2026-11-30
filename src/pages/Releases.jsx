import { useState } from 'react';
import { SteamCard } from '../components/Cards';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchFeatured } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

const TABS = [
  { key: 'newReleases', label: '신작' },
  { key: 'topSellers', label: '최고 판매' },
  { key: 'comingSoon', label: '출시 예정' },
];

export default function Releases() {
  usePageTitle('신작·인기');
  const [tab, setTab] = useState('newReleases');
  const featured = useAsync(fetchFeatured, []);

  // 좌우 방향키로 탭을 옮긴다
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex((t) => t.key === tab);
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    setTab(next.key);
    document.getElementById(`tab-${next.key}`)?.focus();
  };

  const items = featured.result?.data?.[tab] ?? [];
  const ranked = tab === 'topSellers';

  return (
    <>
      <div className="page-head">
        <h1>신작·인기</h1>
        <p>Steam 한국 상점 기준</p>
      </div>

      <div className="tabs" role="tablist" aria-label="목록 종류">
        {TABS.map((t) => (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            aria-controls="tab-panel"
            tabIndex={tab === t.key ? 0 : -1}
            onClick={() => setTab(t.key)}
            onKeyDown={onKeyDown}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {featured.loading && <Loading rows={8} />}
        {featured.error && <ErrorBox onRetry={featured.reload} />}
        {featured.result && (
          <>
            {featured.result.offline && <OfflineNote savedAt={featured.result.savedAt} />}
            {items.length === 0 ? (
              <Empty>표시할 게임이 없습니다.</Empty>
            ) : (
              <div className="grid grid-steam">
                {items.map((item, i) => (
                  <SteamCard key={item.id} item={item} rank={ranked ? i + 1 : undefined} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
