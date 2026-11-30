import { Link, useParams } from 'react-router';
import { NewsCard, Price } from '../components/Cards';
import { Empty, ErrorBox, Loading } from '../components/Status';
import { fetchApp, fetchNews } from '../lib/api';
import { formatMonth, steamStore } from '../lib/format';
import { findGame } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { useImages } from '../lib/useImages';
import { usePageTitle } from '../lib/usePageTitle';
import NotFound from './NotFound';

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
          <div className="steam-info">
            <dl className="info-list">
              <div>
                <dt>가격</dt>
                <dd>
                  <Price price={app.result.data.price} isFree={app.result.data.isFree} />
                </dd>
              </div>
              {app.result.data.releaseDate?.date && (
                <div>
                  <dt>Steam 출시</dt>
                  <dd>{app.result.data.releaseDate.date}</dd>
                </div>
              )}
              {app.result.data.genres.length > 0 && (
                <div>
                  <dt>Steam 장르</dt>
                  <dd>{app.result.data.genres.join(', ')}</dd>
                </div>
              )}
            </dl>
            {app.result.data.shortDescription && (
              <p className="steam-desc">{app.result.data.shortDescription}</p>
            )}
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
            <a className="btn" href={steamStore(appid)} target="_blank" rel="noreferrer">
              Steam 상점에서 보기<span className="sr-only">(새 창)</span>
            </a>
          </div>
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

export default function GameDetail() {
  const { id } = useParams();
  const game = findGame(id);
  const images = useImages();
  usePageTitle(game?.title);
  if (!game) return <NotFound />;

  return (
    <article className="detail">
      <nav aria-label="현재 위치" className="breadcrumb">
        <Link to="/games">게임</Link> <span aria-hidden="true">›</span> <span>{game.title}</span>
      </nav>

      <header className="detail-head" style={{ '--tile': game.color }}>
        <div>
          <h1>{game.title}</h1>
          <p className="en-title" lang="en">
            {game.titleEn}
          </p>
          <p className="detail-summary">{game.summary}</p>
          <a className="btn btn-primary" href={game.site} target="_blank" rel="noreferrer">
            {game.site.includes('steampowered') ? 'Steam 상점' : '공식 사이트'}
            <span className="sr-only">(새 창)</span>
          </a>
        </div>
        <div className="detail-side">
          {(images[game.steamAppId] || game.image) && (
            <img src={images[game.steamAppId] || game.image} alt="" className="detail-img" referrerPolicy="no-referrer" />
          )}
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
          </dl>
        </div>
      </header>

      {game.steamAppId ? (
        <SteamInfo appid={game.steamAppId} />
      ) : (
        <p className="notice">
          이 게임은 Steam에서 팔지 않아 가격·소식은 공식 사이트에서 확인할 수 있습니다.
        </p>
      )}
    </article>
  );
}
