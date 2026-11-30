import { Link, useParams } from 'react-router';
import { ArticleCard } from '../components/Cards';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchDigest, fetchGameNews } from '../lib/api';
import { LABELS } from '../lib/classify';
import { formatDate } from '../lib/format';
import { relatedGames, withCategory } from '../lib/news';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

// 게임 뉴스 한 건. 요약 아래에 게임메카 기사 페이지를 그대로 띄운다.
export default function ArticleDetail() {
  const { id } = useParams();
  const news = useAsync(fetchGameNews, []);
  const digest = useAsync(fetchDigest, []);
  const list = withCategory(news.result?.data ?? [], digest.result);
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
  const more = list.filter((a) => a.id !== id && !a.hidden);
  const sameKind = more.filter((a) => a.category === item.category);
  const others = (sameKind.length >= 3 ? sameKind : more).slice(0, 4);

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
        <a className="btn btn-primary" href={item.url} target="_blank" rel="noreferrer">
          원문 기사 보기<span className="sr-only">({item.source}, 새 창)</span>
        </a>
      </header>

      {item.image && (
        <img className="article-hero" src={item.image} alt="" referrerPolicy="no-referrer" />
      )}

      <section className="article-body" aria-labelledby="summary-title">
        <h2 id="summary-title">요약</h2>
        <p>{item.lead || item.summary}</p>
      </section>

      {/* 기사 전문은 옮기지 않고, 게임메카 모바일 기사 페이지를 그대로 띄운다 (게임메카가 다른 사이트에 띄우는 것을 허용함) */}
      <section className="section" aria-labelledby="source-title">
        <h2 id="source-title">원문 기사</h2>
        {/* 게임메카 모바일 페이지의 머리(로고·메뉴)를 잘라 내고 기사 제목부터 보여 준다 */}
        <div className="article-frame">
          <iframe
            src={`https://m.gamemeca.com/view.php?gid=${item.id}`}
            title={`${item.source} 원문 기사: ${item.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
        <p className="hint">{item.source} 기사 페이지를 그대로 보여 줍니다. 잘 보이지 않으면 위의 "원문 기사 보기"를 눌러 주세요.</p>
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
