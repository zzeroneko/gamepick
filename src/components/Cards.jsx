import { useState } from 'react';
import { Link } from 'react-router';
import { LABELS } from '../lib/classify';
import Icon from './Icons';
import { cleanNewsText, formatMonth, formatWon, steamHeader, steamStore, timeAgo } from '../lib/format';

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

// 직접 고른 게임 카드. 이미지가 없거나 못 불러오면 영어 제목을 크게 쓴 표지를 넣는다.
export function GameCard({ game, price, image }) {
  // 못 불러온 주소를 기억해 두고, 주소가 바뀌면 다시 불러온다
  const [brokenSrc, setBrokenSrc] = useState(null);
  // Steam 헤더 → games.json 의 image(Steam에 없는 게임은 Epic 등 상점 이미지) → 영어 제목 표지 순
  const src = image || game.image || (game.steamAppId ? steamHeader(game.steamAppId) : null);
  return (
    <Link to={`/games/${game.id}`} className="card">
      <div className="thumb">
        {src && src !== brokenSrc ? (
          <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBrokenSrc(src)} />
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
        {game.upcoming && <p className="release-soon">{formatMonth(game.released)} 출시 예정</p>}
        {!game.upcoming && price && <Price price={price} />}
      </div>
    </Link>
  );
}

// Steam 추천 목록(신작·최고 판매)의 항목
export function SteamCard({ item, rank }) {
  return (
    <a href={steamStore(item.id)} className="card" target="_blank" rel="noreferrer">
      <div className="thumb">
        <img src={item.header_image || item.large_capsule_image} alt="" loading="lazy" />
        {rank && (
          <span className="rank">
            {rank}
            <span className="sr-only">위</span>
          </span>
        )}
      </div>
      <div className="card-body">
        <h3>{item.name}</h3>
        <Price price={item} isFree={item.final_price === 0 && !item.discounted} />
      </div>
      <span className="sr-only">(Steam 상점, 새 창)</span>
    </a>
  );
}

// 홈의 "지금 할인" 한 줄
export function SteamRow({ item }) {
  return (
    <li className="deal-row">
      <img src={item.small_capsule_image || item.header_image} alt="" loading="lazy" width="120" height="45" />
      <div className="deal-info">
        <a href={steamStore(item.id)} target="_blank" rel="noreferrer">
          {item.name}
          <span className="sr-only">(Steam 상점, 새 창)</span>
        </a>
      </div>
      <div className="deal-price">
        <Price price={item} isFree={item.final_price === 0 && !item.discounted} />
      </div>
    </li>
  );
}

export function DealRow({ deal, highlight }) {
  return (
    <li className={`deal-row${highlight ? ' is-picked' : ''}`}>
      <img src={deal.thumb} alt="" loading="lazy" width="120" height="45" />
      <div className="deal-info">
        <a href={steamStore(deal.steamAppID)} target="_blank" rel="noreferrer">
          {deal.title}
          <span className="sr-only">(Steam 상점, 새 창)</span>
        </a>
        {highlight && <span className="tag tag-pick">추천 게임</span>}
        <p className="meta">
          {deal.rating ? `Steam 평가: ${deal.rating} (${deal.ratingPercent}%)` : 'Steam 평가 없음'}
          {deal.released && ` · ${deal.released} 출시`}
        </p>
      </div>
      <div className="deal-price">
        <span className="price">
          <span className="discount">-{deal.savings}%</span>
          <del aria-label={`정가 ${formatWon(deal.normalPrice)}`}>{formatWon(deal.normalPrice)}</del>
          <strong>{formatWon(deal.salePrice)}</strong>
        </span>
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

export function SectionHead({ title, to, more = '더 보기' }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {to && (
        <Link to={to} className="more">
          {more}
          <span className="sr-only">: {title}</span>
          <Icon name="next" size={16} />
        </Link>
      )}
    </div>
  );
}
