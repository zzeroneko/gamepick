import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { GameCard, NewsCard, SectionHead, SteamCard } from '../components/Cards';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchFeatured, fetchNews, fetchPrices } from '../lib/api';
import { steamHeader } from '../lib/format';
import { allGames, gameByAppId, steamIds } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

const featuredGames = allGames.filter((g) => g.featured);

function Hero() {
  const [index, setIndex] = useState(0);
  // 움직임 줄이기를 켠 사용자에게는 처음부터 멈춘 상태로 보여 준다
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hovered, setHovered] = useState(false);
  const game = featuredGames[index];

  // 6초마다 다음 게임으로 넘긴다. 마우스를 올리거나 멈춤을 누르면 멈춘다.
  useEffect(() => {
    if (paused || hovered) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % featuredGames.length), 6000);
    return () => clearInterval(timer);
  }, [paused, hovered]);

  return (
    <section
      className="hero"
      style={{ '--tile': game.color }}
      aria-roledescription="carousel"
      aria-label="주목할 게임"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {game.steamAppId && <img className="hero-bg" src={steamHeader(game.steamAppId)} alt="" />}
      <div className="hero-content">
        <p className="eyebrow">주목할 게임</p>
        <h1>{game.title}</h1>
        <p className="hero-meta">
          {game.developer} · {game.genre}
        </p>
        <p className="hero-summary">{game.summary}</p>
        <Link to={`/games/${game.id}`} className="btn btn-primary">
          자세히 보기
        </Link>
      </div>
      <div className="hero-controls">
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? '자동 넘김 재생' : '자동 넘김 멈춤'}
        >
          {paused ? '▶' : '❚❚'}
        </button>
        <ul className="dots">
          {featuredGames.map((g, i) => (
            <li key={g.id}>
              <button
                type="button"
                aria-label={`${i + 1}번째: ${g.title}`}
                aria-current={i === index}
                onClick={() => {
                  setIndex(i);
                  setPaused(true);
                }}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Home() {
  usePageTitle();
  const prices = useAsync(() => fetchPrices(steamIds), []);
  const featured = useAsync(fetchFeatured, []);
  const news = useAsync(() => fetchNews(steamIds, 2), []);

  const onSale = allGames.filter((g) => prices.result?.data?.[g.steamAppId]?.discount_percent > 0);
  const offline = prices.result?.offline || featured.result?.offline || news.result?.offline;
  const savedAt = prices.result?.savedAt || featured.result?.savedAt || news.result?.savedAt;

  return (
    <>
      <Hero />
      {offline && <OfflineNote savedAt={savedAt} />}

      <section className="section">
        <SectionHead title="GamePick 추천 게임" to="/games" more="전체 게임" />
        <div className="grid grid-games">
          {allGames.slice(0, 8).map((g) => (
            <GameCard key={g.id} game={g} price={prices.result?.data?.[g.steamAppId]} />
          ))}
        </div>
      </section>

      {onSale.length > 0 && (
        <section className="section">
          <SectionHead title="추천 게임 할인 중" to="/deals" more="할인 전체" />
          <div className="grid grid-games">
            {onSale.map((g) => (
              <GameCard key={g.id} game={g} price={prices.result.data[g.steamAppId]} />
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <SectionHead title="Steam 특별 할인" to="/deals" />
        {featured.loading && <Loading rows={4} />}
        {featured.error && <ErrorBox onRetry={featured.reload} />}
        {featured.result && (
          <div className="grid grid-steam">
            {featured.result.data.specials.slice(0, 8).map((item) => (
              <SteamCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHead title="최신 소식" to="/news" />
        {news.loading && <Loading rows={3} />}
        {news.error && <ErrorBox onRetry={news.reload} />}
        {news.result && (
          <div className="news-list">
            {news.result.data.slice(0, 5).map((item) => (
              <NewsCard key={item.id} item={item} gameName={gameByAppId(item.appid)?.title} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
