import { useEffect, useState } from 'react';
import { ArticleCard, GameCard, MobileRow, Price, SectionHead, SteamCard } from '../components/Cards';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchFeatured, fetchGameNews, fetchMobile } from '../lib/api';
import { steamStore } from '../lib/format';
import { allGames } from '../lib/games';
import { isHidden, withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { useImages } from '../lib/useImages';
import { usePageTitle } from '../lib/usePageTitle';

// 메인 배너: Steam 최고 판매 상위 게임을 돌아가며 보여 준다
function Hero({ items }) {
  const [index, setIndex] = useState(0);
  // 움직임 줄이기를 켠 사용자에게는 처음부터 멈춘 상태로 보여 준다
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hovered, setHovered] = useState(false);
  const item = items[index];

  // 6초마다 다음 게임으로 넘긴다. 마우스를 올리거나 멈춤을 누르면 멈춘다.
  useEffect(() => {
    if (paused || hovered) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), 6000);
    return () => clearInterval(timer);
  }, [paused, hovered, items.length]);

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="지금 많이 팔리는 게임"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <img className="hero-bg" src={item.header_image} alt="" />
      <div className="hero-content">
        <p className="eyebrow">Steam 최고 판매 {index + 1}위</p>
        <h1>{item.name}</h1>
        <div className="hero-meta">
          <Price price={item} isFree={item.final_price === 0 && !item.discounted} />
        </div>
        <a className="btn btn-primary" href={steamStore(item.id)} target="_blank" rel="noreferrer">
          Steam에서 보기<span className="sr-only">(새 창)</span>
        </a>
      </div>
      <img className="hero-art" src={item.header_image} alt="" />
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
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                aria-label={`${i + 1}위: ${it.name}`}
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
  const featured = useAsync(fetchFeatured, []);
  const news = useAsync(fetchGameNews, []);
  const mobile = useAsync(fetchMobile, []);
  const images = useImages();
  const articles = withCategory(news.result?.data ?? []).filter((a) => !isHidden(a));

  const data = featured.result?.data;
  const offline = featured.result?.offline || news.result?.offline || mobile.result?.offline;
  const savedAt = featured.result?.savedAt || news.result?.savedAt || mobile.result?.savedAt;

  return (
    <>
      {featured.loading && <div className="hero hero-loading" aria-hidden="true" />}
      {data?.topSellers.length > 0 && <Hero items={data.topSellers.slice(0, 5)} />}
      {offline && <OfflineNote savedAt={savedAt} />}

      <section className="section">
        <SectionHead title="최고 판매" to="/releases" />
        {featured.loading && <Loading rows={4} />}
        {featured.error && <ErrorBox onRetry={featured.reload} />}
        {data && (
          <div className="grid grid-steam">
            {data.topSellers.slice(0, 8).map((item, i) => (
              <SteamCard key={item.id} item={item} rank={i + 1} />
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="mobile-title">
        <div className="section-head">
          <h2 id="mobile-title">모바일 인기 게임</h2>
        </div>
        {mobile.loading && <Loading rows={2} />}
        {mobile.error && <ErrorBox onRetry={mobile.reload} />}
        {mobile.result && (
          <>
            <div className="mobile-charts">
              <div>
                <h3>매출 순위</h3>
                <ol className="mobile-list">
                  {mobile.result.data.grossing.slice(0, 5).map((app) => (
                    <MobileRow key={app.id} app={app} />
                  ))}
                </ol>
              </div>
              <div>
                <h3>무료 순위</h3>
                <ol className="mobile-list">
                  {mobile.result.data.free.slice(0, 5).map((app) => (
                    <MobileRow key={app.id} app={app} />
                  ))}
                </ol>
              </div>
            </div>
            <p className="hint">앱스토어 한국 게임 순위입니다. 구글 플레이는 공개된 순위 정보가 없어 싣지 않았습니다.</p>
          </>
        )}
      </section>

      <section className="section">
        <SectionHead title="특별 할인" to="/deals" />
        {featured.loading && <Loading rows={4} />}
        {data && (
          <div className="grid grid-steam">
            {data.specials.slice(0, 8).map((item) => (
              <SteamCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHead title="게임 뉴스" to="/news" />
        {news.loading && <Loading rows={4} />}
        {news.error && <ErrorBox onRetry={news.reload} />}
        {news.result && (
          <div className="article-list">
            {articles.slice(0, 6).map((item) => (
              <ArticleCard key={item.id} item={item} category={item.category} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHead title="새로 나온 게임" to="/releases" />
        {featured.loading && <Loading rows={4} />}
        {data && (
          <div className="grid grid-steam">
            {data.newReleases.slice(0, 4).map((item) => (
              <SteamCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <SectionHead title="GamePick 추천" to="/games" more="전체 게임" />
        <div className="grid grid-games">
          {allGames.slice(0, 4).map((g) => (
            <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
          ))}
        </div>
      </section>
    </>
  );
}
