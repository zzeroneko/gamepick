// 외부 글을 화면에 쓰기 좋게 다듬는 도구

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', hellip: '…' };

// &amp;#039; 처럼 두 번 감싼 것까지 풀리도록 바뀌지 않을 때까지 되풀이한다
export function decodeEntities(text = '') {
  let prev;
  let out = String(text);
  for (let i = 0; i < 3 && out !== prev; i++) {
    prev = out;
    out = out.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
      if (code[0] === '#') {
        const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
      }
      return NAMED[code.toLowerCase()] ?? whole;
    });
  }
  return out;
}

export const squash = (text) => text.replace(/\s+/g, ' ').trim();

// 문장 끝에서 자른다. 중간에서 끊기면 말줄임표를 붙인다.
export function cut(text, max) {
  if (text.length <= max) return text;
  const part = text.slice(0, max);
  const end = Math.max(part.lastIndexOf('다. '), part.lastIndexOf('. '));
  return end > max * 0.5 ? part.slice(0, end + 2).trim() : `${part.trim()}…`;
}

// 게임 소식과 거리가 먼 기사 (회사 실적, 채용, 굿즈 판매 등)
const OFF_TOPIC = /주가|주주|실적|영업이익|매출액|증권|채용|공채|인턴십|사회공헌|기부|봉사|업무협약|MOU|부고|인사 발령|굿즈|팝업 ?스토어/i;

export const isOffTopic = (title) => OFF_TOPIC.test(title);

// 짧은 수정·점검 알림처럼 따로 볼 필요가 적은 공지
const MINOR_NOTICE =
  /hot ?fix|핫픽스|known issues?|알려진 (문제|이슈)|점검 (연장|완료|종료)|maintenance (extended|complete)|server status|서버 상태|설문|survey/i;

export const isMinorNotice = (title) => MINOR_NOTICE.test(title);

// 제목 앞의 [공지], [Notice] 같은 머리말은 화면에서 따로 표시하므로 뺀다
export const cleanTitle = (title) =>
  squash(decodeEntities(title)).replace(/^(\[(공지|안내|notice|news)\]\s*)+/i, '');
