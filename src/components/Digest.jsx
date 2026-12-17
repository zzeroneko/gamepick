import { formatDate } from '../lib/format';

export function IssueBox({ digest }) {
  if (!digest?.issues?.length) return null;
  return (
    <section className="issue-box" aria-labelledby="issue-title">
      <h2 id="issue-title">오늘의 이슈</h2>
      <ol>
        {digest.issues.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <p className="hint">Gemini가 {formatDate(digest.date)}에 게임 뉴스를 읽고 정리했습니다.</p>
    </section>
  );
}

export function SummaryBox({ lines, source = '공지' }) {
  if (!lines?.length) return null;
  return (
    <section className="summary-box" aria-labelledby="summary-title">
      <h2 id="summary-title">요약</h2>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="hint">Gemini 요약입니다. 정확한 내용은 {source === '기사' ? '원문' : '본문'}을 확인해 주세요.</p>
    </section>
  );
}
