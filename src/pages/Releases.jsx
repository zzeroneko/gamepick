import { useSearchParams } from 'react-router';
import { GameCard, SectionHead, SteamCard } from '../components/Cards';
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
  { key: 'comingSoon', label: '출시 예정' },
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
        <p>Steam 한국 상점 기준</p>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="목록 종류" id="releases">
        {tab === 'comingSoon' ? (
          <>
            {/* GamePick이 고른 기대작을 먼저, 그 아래에 Steam이 보여 주는 출시 예정 목록을 둔다 */}
            <section className="section">
              <SectionHead title="기대작" />
              <div className="grid grid-games">
                {upcomingGames.map((g) => (
                  <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
                ))}
              </div>
            </section>
            <section className="section">
              <SectionHead title="Steam 출시 예정" />
              <SteamList featured={featured} tab={tab} />
            </section>
          </>
        ) : (
          <SteamList featured={featured} tab={tab} />
        )}
      </Tabs>
    </>
  );
}
