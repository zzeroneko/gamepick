import { useSearchParams } from 'react-router';
import { GameCard, SteamCard } from '../components/Cards';
import { Empty, ErrorBox, Loading, OfflineNote } from '../components/Status';
import Tabs from '../components/Tabs';
import { fetchFeatured } from '../lib/api';
import { upcomingGames } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { useImages } from '../lib/useImages';
import { usePageTitle } from '../lib/usePageTitle';

const TABS = [
  { key: 'newReleases', label: '신작' },
  { key: 'topSellers', label: '최고 판매' },
  { key: 'comingSoon', label: '출시 예정 기대작' },
];

function SteamList({ featured, tab }) {
  if (featured.loading) return <Loading rows={8} />;
  if (featured.error) return <ErrorBox onRetry={featured.reload} />;
  const items = featured.result.data[tab] ?? [];
  return (
    <>
      {featured.result.offline && <OfflineNote savedAt={featured.result.savedAt} />}
      {items.length === 0 ? (
        <Empty>표시할 게임이 없습니다.</Empty>
      ) : (
        <div className="grid grid-steam">
          {items.map((item, i) => (
            <SteamCard key={item.id} item={item} rank={tab === 'topSellers' ? i + 1 : undefined} />
          ))}
        </div>
      )}
    </>
  );
}

export default function Releases() {
  usePageTitle('신작·인기');
  // 탭을 주소(?tab=)에 담아, 게임을 보고 뒤로 와도 같은 탭이 열리게 한다
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'newReleases';
  const setTab = (next) => setParams(next === 'newReleases' ? {} : { tab: next }, { replace: true });
  const featured = useAsync(fetchFeatured, []);
  const images = useImages();

  return (
    <>
      <div className="page-head">
        <h1>신작·인기</h1>
        <p>신작·최고 판매는 Steam 한국 상점 기준</p>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="목록 종류" id="releases">
        {/* 출시 예정은 Steam 목록(작은 게임 위주) 대신 GamePick이 고른 기대작만 보여 준다 */}
        {tab === 'comingSoon' ? (
          <div className="grid grid-games">
            {upcomingGames.map((g) => (
              <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
            ))}
          </div>
        ) : (
          <SteamList featured={featured} tab={tab} />
        )}
      </Tabs>
    </>
  );
}
