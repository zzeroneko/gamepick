import { Link, useParams } from 'react-router';
import { ArticleCard } from '../components/Cards';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchGameNews } from '../lib/api';
import { LABELS } from '../lib/classify';
import { formatDate } from '../lib/format';
import { isHidden, relatedGames, withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

// 게임 뉴스 한 건. 기사 전문은 옮기지 않고 앞부분 요약과 원문 링크를 보여 준다.
export default function ArticleDetail() {
  const { id } = useParams();
  const news = useAsync(fetchGameNews, []);
  const list = withCategory(news.result?.data ?? []);
  const item = list.find((a) => a.id === id);
  usePageTitle(item?.title ?? '게임 뉴스');

  if (news.loading) return <Loading rows={3} />;
  if (news.error) return <ErrorBox onRetry={news.reload} />;
  if (!item) {
    return (
      <div className="not-found">
        <h1>기사를 찾을 수 없습니다</h1>
        <p>최신 목록에서 내려간 기사입니다.</p>
        <Link to="/news" className="btn btn-primary">
          소식으로
        </Link>
      </div>
    );
  }

  const games = relatedGames(item.title);
  const more = list.filter((a) => a.id !== id && !isHidden(a));
  const sameKind = more.filter((a) => a.category === item.category);
  const others = (sameKind.length >= 3 ? sameKind : more).slice(0, 4);
  const photos = item.photos?.filter((src) => src !== item.image) ?? [];

  return (
    <article className="detail article-detail">
      <nav aria-label="현재 위치" className="breadcrumb">
        <Link to="/news">소식</Link> <span aria-hidden="true">›</span> <span>게임 뉴스</span>
      </nav>
      {news.result.offline && <OfflineNote savedAt={news.result.savedAt} />}

      <header className="article-head">
        <p className="meta">
          {LABELS[item.category] && <span className="tag">{LABELS[item.category]}</span>}
          {item.source} · <time dateTime={new Date(item.date * 1000).toISOString()}>{formatDate(item.date)}</time>
        </p>
        <h1>{item.title}</h1>
      </header>

      {item.image && (
        <img className="article-hero" src={item.image} alt="" referrerPolicy="no-referrer" />
      )}

      <section className="article-body" aria-labelledby="summary-title">
        <h2 id="summary-title">요약</h2>
        <p>{item.lead || item.summary}</p>
        {photos.length > 0 && (
          <ul className="article-photos">
            {photos.map((src) => (
              <li key={src}>
                <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </li>
            ))}
          </ul>
        )}
        <p className="hint">기사 앞부분만 옮겼습니다. 전체 기사는 원문에서 읽어 주세요.</p>
        <a className="btn btn-primary" href={item.url} target="_blank" rel="noreferrer">
          원문 기사 보기<span className="sr-only">({item.source}, 새 창)</span>
        </a>
      </section>

      {games.length > 0 && (
        <section className="section" aria-labelledby="related-title">
          <h2 id="related-title">관련 게임</h2>
          <ul className="related-games">
            {games.map((g) => (
              <li key={g.id}>
                <Link to={`/games/${g.id}`} className="chip-link">
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section className="section" aria-labelledby="more-title">
          <h2 id="more-title">다른 소식</h2>
          <div className="article-list">
            {others.map((a) => (
              <ArticleCard key={a.id} item={a} category={a.category} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
