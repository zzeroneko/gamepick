import { formatDate } from '../lib/format';

// Gemini가 하루 한 번 정리한 오늘의 게임 이슈
export function IssueBox({ digest }) {
  if (!digest?.issues?.length) return null;
  return (
    <section className="issue-box" aria-labelledby="issue-title">
      <h2 id="issue-title">오늘의 게임 이슈</h2>
      <ul>
        {digest.issues.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="hint">Gemini가 {formatDate(digest.date)}에 게임 뉴스를 읽고 정리했습니다.</p>
    </section>
  );
}

// 기사·공지 상세 맨 위의 Gemini 3줄 요약
export function SummaryBox({ lines, source = '공지' }) {
  if (!lines?.length) return null;
  return (
    <section className="issue-box" aria-labelledby="summary-title">
      <h2 id="summary-title">요약</h2>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="hint">Gemini가 {source}를 읽고 요약했습니다. 정확한 내용은 아래 {source === '기사' ? '원문' : '본문'}을 확인해 주세요.</p>
    </section>
  );
}
