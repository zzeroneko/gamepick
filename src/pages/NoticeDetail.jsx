import { Link, useParams } from 'react-router';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { fetchNews } from '../lib/api';
import { formatDate, newsImages, newsParagraphs } from '../lib/format';
import { gameByAppId } from '../lib/games';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

// 추천 게임의 Steam 공지 한 건. 게임 상세와 같은 요청을 써서 캐시를 함께 쓴다.
export default function NoticeDetail() {
  const { appid, gid } = useParams();
  const id = Number(appid);
  const game = gameByAppId(id);
  const news = useAsync(() => fetchNews([id], 5), [id]);
  const item = news.result?.data.find((n) => n.id === gid);
  usePageTitle(item?.title ?? '공지');

  if (news.loading) return <Loading rows={3} />;
  if (news.error) return <ErrorBox onRetry={news.reload} />;
  if (!item) {
    return (
      <div className="not-found">
        <h1>공지를 찾을 수 없습니다</h1>
        <p>최신 공지 목록에서 내려간 글입니다.</p>
        <Link to={game ? `/games/${game.id}` : '/news'} className="btn btn-primary">
          {game ? `${game.title} 정보로` : '소식으로'}
        </Link>
      </div>
    );
  }

  const paragraphs = newsParagraphs(item.contents);
  const [image] = newsImages(item.contents, 1);

  return (
    <article className="detail article-detail">
      <nav aria-label="현재 위치" className="breadcrumb">
        <Link to="/news">소식</Link> <span aria-hidden="true">›</span>{' '}
        {game ? <Link to={`/games/${game.id}`}>{game.title}</Link> : <span>공지</span>}
      </nav>
      {news.result.offline && <OfflineNote savedAt={news.result.savedAt} />}

      <header className="article-head">
        <p className="meta">
          {game && <span className="tag">{game.title}</span>}
          Steam 공지 · <time dateTime={new Date(item.date * 1000).toISOString()}>{formatDate(item.date)}</time>
          {item.korean === false && <span className="tag tag-lang">영문</span>}
        </p>
        <h1 lang={item.korean === false ? 'en' : undefined}>{item.title}</h1>
      </header>

      {image && <img className="article-hero" src={image} alt="" />}

      <section className="article-body" lang={item.korean === false ? 'en' : undefined}>
        {paragraphs.map((line, i) => {
          // 문단 앞 기호로 소제목(##)과 목록(•)을 나눈다
          if (line.startsWith('## ')) return <h2 key={i}>{line.slice(3)}</h2>;
          if (line.startsWith('• ')) {
            return (
              <p key={i} className="bullet">
                {line.slice(2)}
              </p>
            );
          }
          return <p key={i}>{line}</p>;
        })}
      </section>
      <p className="hint">게임사가 Steam에 올린 공지를 읽기 쉽게 정리했습니다. 긴 공지는 앞부분만 보입니다.</p>
      <a className="btn btn-primary" href={item.url} target="_blank" rel="noreferrer">
        Steam에서 원문 보기<span className="sr-only">(새 창)</span>
      </a>
    </article>
  );
}
