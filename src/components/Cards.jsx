import { useState } from 'react';
import { Link } from 'react-router';
import { LABELS } from '../lib/classify';
import { cleanNewsText, formatDollar, formatWon, steamHeader, steamStore, timeAgo } from '../lib/format';

export function Price({ price, isFree }) {
  if (isFree) return <span className="price">무료</span>;
  if (!price) return null;
  const initial = price.initial ?? price.original_price;
  const final = price.final ?? price.final_price;
  const percent = price.discount_percent ?? 0;
  return (
    <span className="price">
      {percent > 0 && (
        <>
          <span className="discount">-{percent}%</span>
          <del aria-label={`정가 ${formatWon(initial)}`}>{formatWon(initial)}</del>
        </>
      )}
      <strong>{formatWon(final)}</strong>
    </span>
  );
}

// 직접 고른 게임 카드. 이미지가 없거나 못 불러오면 색 배경에 영어 제목을 넣는다.
export function GameCard({ game, price, image }) {
  const [broken, setBroken] = useState(false);
  const src = image || (game.steamAppId ? steamHeader(game.steamAppId) : null);
  return (
    <Link to={`/games/${game.id}`} className="card game-card">
      <div className="thumb" style={{ '--tile': game.color }}>
        {src && !broken ? (
          <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <span className="thumb-title" aria-hidden="true">
            {game.titleEn}
          </span>
        )}
      </div>
      <div className="card-body">
        <h3>{game.title}</h3>
        <p className="meta">
          {game.genre} · {game.platforms.join(', ')}
        </p>
        {price && <Price price={price} />}
      </div>
    </Link>
  );
}

// Steam 추천 목록(신작·인기·할인)의 항목
export function SteamCard({ item, rank }) {
  return (
    <a href={steamStore(item.id)} className="card steam-card" target="_blank" rel="noreferrer">
      <div className="thumb">
        <img src={item.large_capsule_image || item.header_image} alt="" loading="lazy" />
        {rank && <span className="rank">{rank}</span>}
      </div>
      <div className="card-body">
        <h3>{item.name}</h3>
        <Price price={item} isFree={item.final_price === 0 && !item.discounted} />
      </div>
      <span className="sr-only">(Steam 상점, 새 창)</span>
    </a>
  );
}

export function DealRow({ deal, highlight }) {
  return (
    <li className={`deal-row${highlight ? ' is-picked' : ''}`}>
      <img src={deal.thumb} alt="" loading="lazy" width="120" height="45" />
      <div className="deal-info">
        <a href={`https://www.cheapshark.com/redirect?dealID=${deal.id}`} target="_blank" rel="noreferrer">
          {deal.title}
          <span className="sr-only">(구매 페이지, 새 창)</span>
        </a>
        {highlight && <span className="tag tag-pick">추천 게임</span>}
        <p className="meta">
          {deal.rating ? `Steam 평가: ${deal.rating} (${deal.ratingPercent}%)` : 'Steam 평가 없음'}
          {deal.metacritic > 0 && ` · 메타크리틱 ${deal.metacritic}`}
        </p>
      </div>
      <div className="deal-price">
        <span className="discount">-{deal.savings}%</span>
        <del aria-label={`정가 ${formatDollar(deal.normalPrice)}`}>{formatDollar(deal.normalPrice)}</del>
        <strong>{formatDollar(deal.salePrice)}</strong>
      </div>
    </li>
  );
}

// 게임사 공지 (Steam). 누르면 GamePick 안의 공지 페이지로 간다.
export function NewsCard({ item, gameName }) {
  const text = cleanNewsText(item.contents);
  return (
    <article className="news-card">
      <p className="meta">
        {gameName && <span className="tag">{gameName}</span>}
        <time dateTime={new Date(item.date * 1000).toISOString()}>{timeAgo(item.date)}</time>
        {item.korean === false && <span className="tag tag-lang">영문</span>}
      </p>
      <h3>
        <Link to={`/news/notice/${item.appid}/${item.id}`}>{item.title}</Link>
      </h3>
      {text && <p className="news-text">{text}</p>}
    </article>
  );
}

// 게임 뉴스 기사 (썸네일 포함). category 는 분류기가 고른 분류.
export function ArticleCard({ item, category }) {
  return (
    <article className="article-card">
      <Link to={`/news/${item.id}`} className="article-link">
        {item.image && <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}
        <div>
          <h3>{item.title}</h3>
          {item.summary && <p className="news-text">{item.summary}</p>}
          <p className="meta">
            {category && LABELS[category] && <span className="tag">{LABELS[category]}</span>}
            {item.source} ·{' '}
            <time dateTime={new Date(item.date * 1000).toISOString()}>{timeAgo(item.date)}</time>
          </p>
        </div>
      </Link>
    </article>
  );
}

// 모바일 게임 순위 한 줄 (앱스토어)
export function MobileRow({ app }) {
  return (
    <li className="mobile-row">
      <span className="mobile-rank" aria-hidden="true">
        {app.rank}
      </span>
      <img src={app.icon} alt="" loading="lazy" width="48" height="48" />
      <div>
        <a href={app.url} target="_blank" rel="noreferrer">
          {app.name}
          <span className="sr-only">(앱스토어, 새 창)</span>
        </a>
        <p className="meta">{app.developer}</p>
      </div>
    </li>
  );
}

export function SectionHead({ title, to, more = '더 보기' }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {to && (
        <Link to={to} className="more">
          {more}
          <span className="sr-only">: {title}</span>
        </Link>
      )}
    </div>
  );
}
