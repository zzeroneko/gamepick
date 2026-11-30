import { useEffect, useRef, useState } from 'react';
import { ArticleCard, GameCard, Price, SectionHead, SteamCard } from '../components/Cards';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchDigest, fetchFeatured, fetchGameNews } from '../lib/api';
import { steamStore } from '../lib/format';
import { allGames, upcomingGames } from '../lib/games';

// 홈 위쪽에 보여 줄 게임 (games.json 의 featured)
const popular = allGames.filter((g) => g.featured);
import { withCategory } from '../lib/news';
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
  const dragStart = useRef(null);
  const dragged = useRef(false);
  const item = items[index];

  // 화살표·드래그로 옮기면 사용자가 보고 있는 것이므로 자동 넘김을 멈춘다
  const go = (step) => {
    setIndex((i) => (i + step + items.length) % items.length);
    setPaused(true);
  };

  // 마우스·손가락으로 좌우로 50px 넘게 끌면 이전·다음 게임으로 넘긴다
  const onPointerDown = (e) => {
    dragStart.current = e.clientX;
    dragged.current = false;
  };
  const onPointerUp = (e) => {
    if (dragStart.current == null) return;
    const dx = e.clientX - dragStart.current;
    dragStart.current = null;
    if (Math.abs(dx) < 50) return;
    dragged.current = true;
    go(dx < 0 ? 1 : -1);
  };
  // 끌고 난 직후의 클릭(링크 열림)은 막는다
  const onClickCapture = (e) => {
    if (!dragged.current) return;
    e.preventDefault();
    e.stopPropagation();
    dragged.current = false;
  };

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
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onClickCapture={onClickCapture}
      onDragStart={(e) => e.preventDefault()}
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
      <button type="button" className="hero-nav hero-prev" onClick={() => go(-1)} aria-label="이전 게임">
        ‹
      </button>
      <button type="button" className="hero-nav hero-next" onClick={() => go(1)} aria-label="다음 게임">
        ›
      </button>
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
  const images = useImages();
  const digest = useAsync(fetchDigest, []);
  const articles = withCategory(news.result?.data ?? [], digest.result).filter((a) => !a.hidden);

  const data = featured.result?.data;
  const offline = featured.result?.offline || news.result?.offline;
  const savedAt = featured.result?.savedAt || news.result?.savedAt;

  return (
    <>
      {featured.loading && <div className="hero hero-loading" aria-hidden="true" />}
      {data?.topSellers.length > 0 && <Hero items={data.topSellers.slice(0, 5)} />}
      {offline && <OfflineNote savedAt={savedAt} />}

      <section className="section">
        <SectionHead title="인기 게임" to="/games" more="전체 게임" />
        <div className="grid grid-games">
          {popular.map((g) => (
            <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHead title="출시 예정 기대작" to="/games?status=upcoming" more="전체 보기" />
        <div className="grid grid-games">
          {upcomingGames.slice(0, 4).map((g) => (
            <GameCard key={g.id} game={g} image={images[g.steamAppId]} />
          ))}
        </div>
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

      {/* 최고 판매는 맨 위 배너가, 신작은 신작·인기 메뉴가 보여 주므로 홈에는 할인만 둔다 */}
      <section className="section">
        <SectionHead title="특별 할인" to="/deals" />
        {featured.loading && <Loading rows={4} />}
        {featured.error && <ErrorBox onRetry={featured.reload} />}
        {data && (
          <div className="grid grid-steam">
            {data.specials.slice(0, 8).map((item) => (
              <SteamCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
