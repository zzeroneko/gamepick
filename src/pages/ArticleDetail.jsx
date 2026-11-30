import { Link, useParams } from 'react-router';
import { ArticleCard } from '../components/Cards';
import { SummaryBox } from '../components/Digest';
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
  const aiSummary = digest.result?.summaries?.[item.id];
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

      {/* Gemini가 오늘 요약한 기사는 3줄 요약을, 그 뒤에 올라온 기사는 기사 첫머리를 보여 준다 */}
      {aiSummary ? (
        <SummaryBox lines={aiSummary} source="기사" />
      ) : (
        <section className="article-body" aria-labelledby="summary-title">
          <h2 id="summary-title">요약</h2>
          <p>{item.lead || item.summary}</p>
        </section>
      )}

      {/* 기사 전문은 옮기지 않고, 게임메카 모바일 기사 페이지를 그대로 띄운다 (게임메카가 다른 사이트에 띄우는 것을 허용함) */}
      <section className="section" aria-labelledby="source-title">
        <h2 id="source-title">원문 기사</h2>
        {/* 게임메카 페이지의 머리(로고·메뉴)는 위로 밀어 가리고, 창 안 스크롤을 막아 기사 아래의 댓글·커뮤니티·광고가 보이지 않게 한다.
            다른 사이트 페이지라 기사가 어디서 끝나는지 알 수 없으므로 앞부분만 보여 주고 나머지는 원문에서 읽게 한다 */}
        <div className="article-frame">
          <iframe
            src={`https://m.gamemeca.com/view.php?gid=${item.id}`}
            title={`${item.source} 원문 기사 앞부분: ${item.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            scrolling="no"
            tabIndex={-1}
          />
          <div className="article-frame-more">
            <a className="btn btn-primary" href={item.url} target="_blank" rel="noreferrer">
              {item.source}에서 이어 읽기<span className="sr-only">(새 창)</span>
            </a>
          </div>
        </div>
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
