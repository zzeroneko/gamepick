import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArticleCard, NewsCard, Price } from '../components/Cards';
import { Empty, ErrorBox, Loading } from '../components/Status';
import { fetchApp, fetchDigest, fetchGameNews, fetchNews } from '../lib/api';
import { formatMonth, steamHeader, steamStore } from '../lib/format';
import { findGame } from '../lib/games';
import { articlesAbout, withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';
import NotFound from './NotFound';

// Steam 가격·스크린샷·공지
function SteamInfo({ appid }) {
  const app = useAsync(() => fetchApp(appid), [appid]);
  const news = useAsync(() => fetchNews([appid], 5), [appid]);

  return (
    <>
      <section className="section" aria-labelledby="steam-title">
        <h2 id="steam-title">Steam 정보</h2>
        {app.loading && <Loading rows={2} />}
        {app.error && <ErrorBox onRetry={app.reload} message="Steam 정보를 불러오지 못했습니다." />}
        {app.result && (
          <>
            <p className="steam-price">
              <span className="sr-only">가격 </span>
              <Price price={app.result.data.price} isFree={app.result.data.isFree} />
            </p>
            {app.result.data.screenshots.length > 0 && (
              <ul className="shots">
                {app.result.data.screenshots.map((s, i) => (
                  <li key={s.thumb}>
                    <a href={s.full} target="_blank" rel="noreferrer">
                      <img src={s.thumb} alt={`스크린샷 ${i + 1}`} loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section className="section" aria-labelledby="news-title">
        <h2 id="news-title">공식 공지</h2>
        {news.loading && <Loading rows={2} />}
        {news.error && <ErrorBox onRetry={news.reload} />}
        {news.result &&
          (news.result.data.length === 0 ? (
            <Empty>아직 올라온 소식이 없습니다.</Empty>
          ) : (
            <div className="news-list">
              {news.result.data.map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </div>
          ))}
      </section>
    </>
  );
}

// Steam에 없는 게임은 공지 대신 게임 뉴스에서 이 게임이 나온 기사를 보여 준다
function RelatedNews({ game }) {
  const news = useAsync(fetchGameNews, []);
  const digest = useAsync(fetchDigest, []);
  const articles = articlesAbout(game, withCategory(news.result?.data ?? [], digest.result));

  return (
    <section className="section" aria-labelledby="related-news-title">
      <h2 id="related-news-title">관련 뉴스</h2>
      {news.loading && <Loading rows={2} variant="rows" />}
      {news.error && <ErrorBox onRetry={news.reload} />}
      {news.result &&
        (articles.length === 0 ? (
          <Empty>최근 뉴스에 이 게임 소식이 없습니다.</Empty>
        ) : (
          <div className="article-list">
            {articles.map((item) => (
              <ArticleCard key={item.id} item={item} category={item.category} />
            ))}
          </div>
        ))}
    </section>
  );
}

const storeLabel = (url) => {
  if (url.includes('steampowered')) return 'Steam 상점';
  if (url.includes('play.google')) return 'Google Play';
  if (url.includes('epicgames')) return '에픽게임즈 상점';
  return '공식 사이트';
};

export default function GameDetail() {
  const { id } = useParams();
  const game = findGame(id);
  const [brokenSrc, setBrokenSrc] = useState(null);
  usePageTitle(game?.title);
  if (!game) return <NotFound />;
  const image = game.image || (game.steamAppId ? steamHeader(game.steamAppId) : null);

  return (
    <article className="detail">
      <nav aria-label="현재 위치" className="breadcrumb">
        <Link to="/games">게임</Link> <span aria-hidden="true">›</span> <span>{game.title}</span>
      </nav>

      <header className="detail-head">
        <div className="detail-media">
          {image && image !== brokenSrc ? (
            <img src={image} alt="" referrerPolicy="no-referrer" onError={() => setBrokenSrc(image)} />
          ) : (
            <span className="thumb-title" aria-hidden="true">
              {game.titleEn}
            </span>
          )}
        </div>
        <div className="detail-text">
          <p className="en-title" lang="en">
            {game.titleEn}
          </p>
          <h1>{game.title}</h1>
          <p className="detail-summary">{game.summary}</p>
          <div className="action-bar">
            <a className="btn btn-primary" href={game.site} target="_blank" rel="noreferrer">
              {storeLabel(game.site)}
              <span className="sr-only">(새 창)</span>
            </a>
            {game.steamAppId && !game.site.includes('steampowered') && (
              <a className="btn" href={steamStore(game.steamAppId)} target="_blank" rel="noreferrer">
                Steam 상점<span className="sr-only">(새 창)</span>
              </a>
            )}
          </div>
        </div>
      </header>

      <dl className="info-list">
        <div>
          <dt>개발</dt>
          <dd>{game.developer}</dd>
        </div>
        <div>
          <dt>{game.upcoming ? '출시 예정' : '첫 출시'}</dt>
          <dd>{formatMonth(game.released)}</dd>
        </div>
        <div>
          <dt>장르</dt>
          <dd>{game.genre}</dd>
        </div>
        <div>
          <dt>플랫폼</dt>
          <dd>{game.platforms.join(', ')}</dd>
        </div>
        {game.pricing && (
          <div className="info-wide">
            <dt>요금</dt>
            <dd>{game.pricing}</dd>
          </div>
        )}
        {game.stores && (
          <div className="info-stores">
            <dt>상점</dt>
            <dd>
              {game.stores.map((url) => (
                <a key={url} className="btn" href={url} target="_blank" rel="noreferrer">
                  {storeLabel(url)}
                  <span className="sr-only">(새 창)</span>
                </a>
              ))}
            </dd>
          </div>
        )}
      </dl>

      {game.steamAppId ? <SteamInfo appid={game.steamAppId} /> : <RelatedNews game={game} />}
    </article>
  );
}
