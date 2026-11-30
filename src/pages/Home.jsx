import { ArticleCard, GameCard, SectionHead, SteamRow } from '../components/Cards';
import { IssueBox } from '../components/Digest';
import Shelf from '../components/Shelf';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchDigest, fetchFeatured, fetchGameNews } from '../lib/api';
import { allGames, upcomingGames } from '../lib/games';
import { withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { useImages } from '../lib/useImages';
import { usePageTitle } from '../lib/usePageTitle';

const popular = allGames.filter((g) => g.featured);

export default function Home() {
  usePageTitle();
  const featured = useAsync(fetchFeatured, []);
  const news = useAsync(fetchGameNews, []);
  const images = useImages();
  const digest = useAsync(fetchDigest, []);
  const articles = withCategory(news.result?.data ?? [], digest.result);

  const data = featured.result?.data;
  const offline = featured.result?.offline || news.result?.offline;
  const savedAt = featured.result?.savedAt || news.result?.savedAt;

  return (
    <>
      <h1 className="sr-only">GamePick</h1>
      {offline && <OfflineNote savedAt={savedAt} />}
      <IssueBox digest={digest.result} />

      <section className="section">
        <SectionHead title="인기 게임" to="/games" more="전체" />
        <Shelf label="인기 게임">
          {popular.map((g) => (
            <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
          ))}
        </Shelf>
      </section>

      <div className="home-cols">
        <section className="section">
          <SectionHead title="지금 할인" to="/store" more="상점" />
          {featured.loading && <Loading rows={5} variant="rows" />}
          {featured.error && <ErrorBox onRetry={featured.reload} />}
          {data && (
            <ul className="deal-list">
              {data.specials.slice(0, 5).map((item) => (
                <SteamRow key={item.id} item={item} />
              ))}
            </ul>
          )}
        </section>

        <section className="section">
          <SectionHead title="게임 뉴스" to="/news" more="소식" />
          {news.loading && <Loading rows={4} variant="rows" />}
          {news.error && <ErrorBox onRetry={news.reload} />}
          {news.result && (
            <div className="article-list compact">
              {articles.slice(0, 4).map((item) => (
                <ArticleCard key={item.id} item={item} category={item.category} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="section">
        <SectionHead title="출시 예정 기대작" to="/games?status=upcoming" more="전체" />
        <Shelf label="출시 예정 기대작">
          {upcomingGames.map((g) => (
            <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
          ))}
        </Shelf>
      </section>
    </>
  );
}
