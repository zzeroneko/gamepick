// Steam 가격은 원 단위에 100이 곱해져서 온다 (예: 1650000 → 16,500원)
export function formatWon(cents) {
  if (cents == null) return '';
  if (cents === 0) return '무료';
  return `${Math.round(cents / 100).toLocaleString('ko-KR')}원`;
}

export function formatDollar(value) {
  if (value == null || Number.isNaN(value)) return '';
  return value === 0 ? '무료' : `$${value.toFixed(2)}`;
}

export function formatDate(unixSeconds) {
  return new Date(unixSeconds * 1000).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function timeAgo(unixSeconds) {
  const diff = Date.now() / 1000 - unixSeconds;
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`;
  return formatDate(unixSeconds);
}

// "2027-02" → "2027년 2월", 달이 정해지지 않은 "2027" → "2027년"
export function formatMonth(yyyyMm) {
  const [y, m] = yyyyMm.split('-');
  return m ? `${y}년 ${Number(m)}월` : `${y}년`;
}

// Steam 뉴스 본문에는 BBCode, HTML, 이미지 자리표시자가 섞여 있다.
// \[ 처럼 역슬래시가 붙은 대괄호는 글자이므로 지우지 않는다.
export function cleanNewsText(text = '') {
  return text
    .replace(/\\\[/g, '\u0001')
    .replace(/\\\]/g, '\u0002')
    .replace(/\{STEAM_CLAN_IMAGE\}\S*/g, '')
    .replace(/\[\/?[^\]]+\]/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\u0001/g, '[')
    .replace(/\u0002/g, ']')
    .replace(/\s+/g, ' ')
    .trim();
}

export const steamHeader = (appid) =>
  `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;

export const steamStore = (appid) => `https://store.steampowered.com/app/${appid}/`;
