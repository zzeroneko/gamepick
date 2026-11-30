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

export function formatMonth(yyyyMm) {
  const [y, m] = yyyyMm.split('-');
  return `${y}년 ${Number(m)}월`;
}

// Steam 뉴스 본문에는 BBCode, HTML, 이미지 자리표시자가 섞여 있다
export function cleanNewsText(text = '') {
  return text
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
    .replace(/\s+/g, ' ')
    .trim();
}

export const steamHeader = (appid) =>
  `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;

export const steamStore = (appid) => `https://store.steampowered.com/app/${appid}/`;

const CLAN_IMAGES = 'https://clan.akamai.steamstatic.com/images/';

// Steam 공지 본문을 문단 배열로 바꾼다. 줄바꿈 역할을 하는 태그는 문단 경계로 쓴다.
export function newsParagraphs(text = '', max = 30) {
  return text
    .replace(/\[img[^\]]*\]([^[]*\[\/img\])?|<img[^>]*>/gi, '')
    .replace(/\[h\d\]|<h\d[^>]*>/gi, '\n## ')
    .replace(/\[\*\]/g, '\n• ')
    .replace(/\[\/?(p|h\d|list|olist|br|hr)[^\]]*\]|<\/?(p|h\d|ul|ol|li|br|hr)[^>]*>/gi, '\n')
    .split(/\n+/)
    .map(cleanNewsText)
    .filter((line) => line && line !== '•' && line !== '##')
    .slice(0, max);
}

// 본문에 들어 있는 그림 주소. {STEAM_CLAN_IMAGE} 는 Steam 그림 서버 주소의 자리표시자다.
export function newsImages(text = '', max = 2) {
  const found = [
    ...text.matchAll(/\[img(?:\s+src=["']?([^"'\]\s]+)["']?)?[^\]]*\](?:([^[]*)\[\/img\])?/gi),
  ].map((m) => (m[1] || m[2] || '').trim());
  return [...new Set(found)]
    .map((src) => src.replace('{STEAM_CLAN_IMAGE}/', CLAN_IMAGES).replace('{STEAM_CLAN_IMAGE}', CLAN_IMAGES))
    .filter((src) => /^https:\/\//.test(src))
    .slice(0, max);
}
