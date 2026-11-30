import { Link, useParams } from 'react-router';
import { ErrorBox, Loading, OfflineNote } from '../components/Status';
import { NoticeSummary } from '../components/Digest';
import { fetchApp, fetchDigest, fetchNews } from '../lib/api';
import { formatDate } from '../lib/format';
import { gameByAppId } from '../lib/games';
import { noticeTextLength, parseNotice, SUMMARY_MIN_TEXT } from '../lib/notice';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';

// 추천 게임의 Steam 공지 한 건. 본문 전체(full)를 받아 문단·그림·영상·상점 칸으로 나눠 그린다.
// 공지 본문 블록 하나. 그림·영상·Steam 상점 칸은 공지에 넣은 자리에 그대로 보여 준다.
function NoticeBlock({ block }) {
  switch (block.type) {
    case 'h':
      return <h2>{block.text}</h2>;
    case 'li':
      return <p className="bullet">{block.text}</p>;
    case 'img':
      return <img className="notice-img" src={block.src} alt="" loading="lazy" />;
    case 'youtube':
      return (
        <div className="notice-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${block.id}`}
            title="공지 영상 (YouTube)"
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
          />
        </div>
      );
    case 'steam':
      return <StoreWidget appid={block.id} />;
    default:
      return <p>{block.text}</p>;
  }
}

// Steam 상점 위젯. 한국 상점에서 팔지 않는 상품(예: 우마무스메 글로벌판)은 위젯이 "오류"만 보여 주므로,
// 먼저 한국 상점 정보를 받아 보고 있을 때만 띄운다
function StoreWidget({ appid }) {
  const app = useAsync(() => fetchApp(appid), [appid]);
  if (!app.result) return null;
  return (
    <iframe
      className="notice-store"
      src={`https://store.steampowered.com/widget/${appid}/`}
      title={`Steam 상점: ${app.result.data.name}`}
      loading="lazy"
    />
  );
}

export default function NoticeDetail() {
  const { appid, gid } = useParams();
  const id = Number(appid);
  const game = gameByAppId(id);
  const news = useAsync(() => fetchNews([id], 5, true), [id]);
  const digest = useAsync(fetchDigest, []);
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

  const blocks = parseNotice(item.contents);
  // 글이 짧거나 내용이 대부분 이미지인 공지는 본문만으로 충분하므로 요약을 보여 주지 않는다
  const needsSummary = noticeTextLength(blocks) >= SUMMARY_MIN_TEXT;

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
        <a className="btn btn-primary" href={item.url} target="_blank" rel="noreferrer">
          Steam에서 원문 보기<span className="sr-only">(새 창)</span>
        </a>
      </header>

      {needsSummary && <NoticeSummary lines={digest.result?.notices?.[item.id]} />}

      <section className="article-body" lang={item.korean === false ? 'en' : undefined}>
        {blocks.map((block, i) => (
          <NoticeBlock key={i} block={block} />
        ))}
      </section>
      <p className="hint">게임사가 Steam에 올린 공지를 읽기 쉽게 정리했습니다.</p>
    </article>
  );
}
