// 하루 한 번 Gemini로 게임 뉴스를 분류·요약하고 추천 게임의 Steam 공지를 요약한다.
// 결과는 /api/digest 응답을 CDN이 하루 동안 저장하는 방식으로 하루 1번만 부른다.
import games from '../../src/data/games.json' with { type: 'json' };
import { getGameNews, getNews } from './upstream.js';

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';
const CATEGORIES = ['R', 'U', 'S', 'E', 'I', 'X'];
// 이보다 글자(공백 제외)가 적은 공지는 요약하지 않는다 (화면의 src/lib/notice.js 와 같은 값)
const SUMMARY_MIN_TEXT = 300;

// 공지 본문에서 꾸밈 기호를 지운다. \[ 처럼 역슬래시가 붙은 대괄호는 글자라 남긴다.
const plain = (text = '') =>
  text
    .replace(/\\\[/g, '\u0001')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u0001/g, '[')
    .replace(/\\\]/g, ']')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function buildPrompt(articles, notices) {
  return `너는 한국어 게임 정보 사이트의 편집자다. 아래 자료를 읽고 JSON 하나만 답한다.

1. issues: 오늘 게임 뉴스에서 눈에 띄는 이슈 3개를 한 문장씩(40자 안팎) 쓴다. 신작 출시, 대형 업데이트, e스포츠 대회 소식을 먼저 고르고, 공지에 나온 게임의 소식이면 더 앞에 둔다. 회사 실적·사회공헌·굿즈·하드웨어 기사는 고르지 않는다. 같은 게임은 한 번만 고른다.
2. articles: 기사마다 분류 하나를 고른다. R=신작·출시, U=기존 게임 업데이트·이벤트·협업, S=할인·무료 배포, E=e스포츠·대회, I=업계·순위·수상·정책, X=그 밖(회사 실적, 사회공헌, 굿즈, 하드웨어 등).
3. summaries: 기사마다 본문을 읽고 핵심을 한국어로 요약한다. 내용에 맞게 1~3줄(줄마다 50자 안팎)로 쓰고, 짧은 기사는 1줄이면 된다. 제목을 되풀이하지 않는다.
4. notices: 공지마다 핵심을 1~3줄(줄마다 50자 안팎)의 한국어로 요약한다. 내용이 적으면 줄 수도 줄인다. 영어 공지도 한국어로 쓴다. 본문이 이미 짧거나, 내용이 대부분 이미지·상점 링크라서 글로 요약할 것이 없는 공지는 넣지 않는다.

형식: {"issues": ["...", "...", "..."], "articles": {"기사id": "R"}, "summaries": {"기사id": ["...", "..."]}, "notices": {"공지id": ["...", "..."]}}

[기사]
${articles.map((a) => `${a.id}\t${a.title}\t${a.body ?? a.summary}`).join('\n')}

[공지]
${notices.map((n) => `${n.id}\t${n.game}\t${n.title}\t${plain(n.contents).slice(0, 1500)}`).join('\n')}`;
}

async function askGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('no key');
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const res = await fetch(`${GEMINI}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      // 생각 단계를 낮춰야 요약 수십 개를 제한 시간 안에 받는다. Gemini 3 계열은 temperature를 기본값으로 둔다
      generationConfig: { responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'low' } },
    }),
    signal: AbortSignal.timeout(110000),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  return JSON.parse(text);
}

// 모델이 형식을 어겨도 화면이 깨지지 않도록 알맞은 값만 남긴다
function sanitize(raw, articles, notices) {
  const strings = (list, max) =>
    (Array.isArray(list) ? list : []).filter((s) => typeof s === 'string' && s.trim()).slice(0, max);
  const articleIds = new Set(articles.map((a) => a.id));
  const noticeIds = new Set(notices.map((n) => n.id));
  const categories = {};
  for (const [id, code] of Object.entries(raw?.articles ?? {})) {
    if (articleIds.has(id) && CATEGORIES.includes(code)) categories[id] = code;
  }
  // { id: [줄, ...] } 에서 실제로 있는 id와 3줄까지만 남긴다
  const lineMap = (map, ids) => {
    const out = {};
    for (const [id, lines] of Object.entries(map ?? {})) {
      const kept = strings(lines, 3);
      if (ids.has(id) && kept.length) out[id] = kept;
    }
    return out;
  };
  return {
    issues: strings(raw?.issues, 3),
    categories,
    summaries: lineMap(raw?.summaries, articleIds),
    notices: lineMap(raw?.notices, noticeIds),
  };
}

// 같은 날에는 처음 만든 결과를 다시 쓴다. 볼 때마다 Gemini를 부르면 이슈가 매번 달라진다
let saved = null;

export async function getDigest() {
  // 키가 없으면 뉴스·공지를 받으러 가지도 않는다
  if (!process.env.GEMINI_API_KEY) throw new Error('no key');
  const day = new Date().toLocaleDateString('sv', { timeZone: 'Asia/Seoul' });
  if (saved?.day !== day) {
    const made = { day, result: makeDigest() };
    saved = made;
    made.result.catch(() => {
      if (saved === made) saved = null;
    });
  }
  return saved.result;
}

async function makeDigest() {
  // 공지는 인기 게임(featured) 중 Steam에 있는 것만 요약한다
  const steamGames = games.filter((g) => g.steamAppId && g.featured);
  const [articles, notices] = await Promise.all([
    getGameNews(20, true),
    getNews(steamGames.map((g) => g.steamAppId).join(','), 4, true),
  ]);
  const named = notices.map((n) => ({ ...n, game: steamGames.find((g) => g.steamAppId === n.appid)?.title ?? '' }));
  // 글이 짧은 공지(대부분 이미지인 공지 포함)는 요약할 필요가 없어 Gemini에 보내지 않는다
  const long = named.filter((n) => plain(n.contents).replace(/\s+/g, '').length >= SUMMARY_MIN_TEXT);
  const raw = await askGemini(buildPrompt(articles, long));
  return { date: Math.floor(Date.now() / 1000), ...sanitize(raw, articles, long) };
}
