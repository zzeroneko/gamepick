// Steam 공지 본문(BBCode 비슷한 형식)을 화면에 그릴 블록 배열로 바꾼다.
// 블록: { type: 'p' | 'h' | 'li' | 'img' | 'youtube' | 'steam', text?, src?, id? }

const CLAN_IMAGES = 'https://clan.akamai.steamstatic.com/images/';
const MARK = '\u0003';

const unquote = (value = '') => value.trim().replace(/^["']|["']$/g, '');

function imageUrl(src) {
  const url = unquote(src).replace(/\{STEAM_CLAN_IMAGE\}\/?/, CLAN_IMAGES);
  return /^https:\/\//.test(url) ? url : '';
}

function decode(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export function parseNotice(body = '', max = 200) {
  const text = body
    // \[신규 캐릭터] 처럼 역슬래시가 붙은 대괄호는 꾸밈 기호가 아니라 글자다
    .replace(/\\\[/g, '\u0001')
    .replace(/\\\]/g, '\u0002')
    .replace(/\[previewyoutube=["']?([\w-]{6,})[^\]]*\](\[\/previewyoutube\])?/gi, `\n${MARK}youtube:$1\n`)
    .replace(/\[dynamiclink[^\]]*href=["']?([^"'\]\s]+)["']?[^\]]*\](\[\/dynamiclink\])?/gi, (whole, href) => {
      const app = href.match(/store\.steampowered\.com\/app\/(\d+)/);
      return app ? `\n${MARK}steam:${app[1]}\n` : '';
    })
    .replace(/\[img(?:\s+src=([^\]]+))?\]([^[]*)\[\/img\]/gi, (whole, src, inner) => {
      const url = imageUrl(src || inner);
      return url ? `\n${MARK}img:${url}\n` : '';
    })
    .replace(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi, (whole, src) => `\n${MARK}img:${src}\n`)
    .replace(/\[h\d\]|<h\d[^>]*>/gi, '\n## ')
    .replace(/\[\*\]|<li[^>]*>/gi, '\n• ')
    .replace(/\[\/?(p|h\d|list|olist|br|hr|table|tr)[^\]]*\]|<\/?(p|h\d|ul|ol|li|br|hr|div)[^>]*>/gi, '\n')
    // 나머지 꾸밈 기호([b], [url=...] 등)는 지우고 안의 글자만 남긴다
    .replace(/\[\/?[a-z]+[^\]]*\]/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\u0001/g, '[')
    .replace(/\u0002/g, ']');

  const blocks = [];
  for (const raw of text.split('\n')) {
    const line = decode(raw).replace(/https?:\/\/\S+/g, (url) => (raw.startsWith(MARK) ? url : '')).replace(/\s+/g, ' ').trim();
    if (!line || line === '•' || line === '##') continue;
    if (line.startsWith(MARK)) {
      const [type, ...rest] = line.slice(1).split(':');
      const value = rest.join(':');
      if (type === 'img') blocks.push({ type, src: value });
      else blocks.push({ type, id: value });
    } else if (line.startsWith('## ')) blocks.push({ type: 'h', text: line.slice(3) });
    // "[신규 캐릭터]" 처럼 대괄호만 있는 줄은 소제목으로 쓴다
    else if (/^\[[^\]]+\]$/.test(line)) blocks.push({ type: 'h', text: line.slice(1, -1) });
    else if (line.startsWith('• ')) blocks.push({ type: 'li', text: line.slice(2) });
    else blocks.push({ type: 'p', text: line });
    if (blocks.length >= max) break;
  }
  return blocks;
}

// 공지 글자 수 (이미지·영상·상점 칸은 빼고). 글이 짧으면 요약을 붙이지 않는다.
export const SUMMARY_MIN_TEXT = 300;
export const noticeTextLength = (blocks) =>
  blocks.reduce((sum, b) => sum + (b.text ? b.text.replace(/\s+/g, '').length : 0), 0);
