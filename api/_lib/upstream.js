// Steam·CheapShark 요청을 모아 둔 곳. 브라우저에서 바로 부르면 CORS에 막혀서 서버에서 대신 받는다.
import { cleanTitle, cut, decodeEntities, isMinorNotice, isOffTopic, squash } from './text.js';

const STEAM_SITE = 'https://store.steampowered.com';
const STEAM_STORE = `${STEAM_SITE}/api`;
const CHEAPSHARK = 'https://www.cheapshark.com/api/1.0';

async function getJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'GamePick/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return { data: await res.json(), headers: res.headers };
}

const toIds = (value) =>
  String(value || '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^\d+$/.test(id))
    .slice(0, 30);

export async function getFeatured() {
  const { data } = await getJson(`${STEAM_STORE}/featuredcategories?cc=kr&l=koreana`);
  // type 0 이 게임이고, 나머지는 묶음 상품이라 뺀다
  const pick = (key) => (data?.[key]?.items ?? []).filter((item) => item.type === 0);
  return {
    specials: pick('specials'),
    newReleases: pick('new_releases'),
    topSellers: pick('top_sellers'),
    comingSoon: pick('coming_soon'),
  };
}

// 여러 게임의 가격만 한 번에 받는다 (Steam은 price_overview 필터일 때만 여러 개를 허용)
export async function getPrices(appids) {
  const ids = toIds(appids);
  if (ids.length === 0) return {};
  const { data } = await getJson(
    `${STEAM_STORE}/appdetails?appids=${ids.join(',')}&cc=kr&filters=price_overview`,
  );
  const prices = {};
  for (const id of ids) {
    const entry = data?.[id];
    if (!entry?.success) continue;
    // 무료 게임은 data가 빈 배열로 온다
    prices[id] = Array.isArray(entry.data) ? null : (entry.data?.price_overview ?? null);
  }
  return prices;
}

export async function getApp(appid) {
  const [id] = toIds(appid);
  if (!id) throw new Error('bad appid');
  const { data } = await getJson(`${STEAM_STORE}/appdetails?appids=${id}&cc=kr&l=koreana`);
  if (!data?.[id]?.success) throw new Error('not found');
  const app = data[id].data;
  return {
    appid: Number(id),
    name: app.name,
    shortDescription: app.short_description,
    headerImage: app.header_image,
    isFree: app.is_free,
    price: app.price_overview ?? null,
    releaseDate: app.release_date ?? null,
    developers: app.developers ?? [],
    publishers: app.publishers ?? [],
    genres: (app.genres ?? []).map((g) => g.description),
    platforms: app.platforms ?? {},
    screenshots: (app.screenshots ?? []).slice(0, 6).map((s) => ({
      thumb: s.path_thumbnail,
      full: s.path_full,
    })),
  };
}

// 게임사가 Steam에 올린 공지. lang_list=4_0 은 한국어(4)가 있으면 한국어, 없으면 영어(0)로 받는다.
// 핫픽스·점검 연장 같은 짧은 알림은 빼므로, 조금 넉넉하게 받아서 count개만 남긴다.
export async function getNews(appids, count = 5) {
  const ids = toIds(appids).slice(0, 12);
  const size = Math.min(Math.max(Number(count) || 5, 1), 10);
  const results = await Promise.allSettled(
    ids.map((id) =>
      getJson(
        `${STEAM_SITE}/events/ajaxgetadjacentpartnerevents/?appid=${id}&count_before=0&count_after=${size * 2}&lang_list=4_0`,
      ),
    ),
  );
  const items = [];
  results.forEach((result, i) => {
    if (result.status !== 'fulfilled') return;
    const kept = [];
    for (const event of result.value.data?.events ?? []) {
      const body = event.announcement_body ?? {};
      const title = cleanTitle(body.headline || event.event_name || '');
      if (!title || isMinorNotice(title)) continue;
      kept.push({
        id: event.gid,
        appid: Number(ids[i]),
        title,
        url: `https://store.steampowered.com/news/app/${ids[i]}/view/${event.gid}`,
        contents: decodeEntities(body.body ?? '').slice(0, 4000),
        korean: body.language === 4,
        date: body.posttime ?? event.rtime32_start_time,
      });
    }
    items.push(...kept.slice(0, size));
  });
  return items.sort((a, b) => b.date - a.date);
}

// 게임 헤더 이미지. 최근 게임은 주소에 해시가 들어가서 appdetails로 받아야 한다.
export async function getImages(appids) {
  const ids = toIds(appids);
  const results = await Promise.allSettled(
    ids.map((id) => getJson(`${STEAM_STORE}/appdetails?appids=${id}&filters=basic`)),
  );
  const images = {};
  results.forEach((result, i) => {
    const app = result.status === 'fulfilled' ? result.value.data?.[ids[i]] : null;
    if (app?.success && app.data?.header_image) images[ids[i]] = app.data.header_image;
  });
  return images;
}

// 국내 게임 뉴스 (게임메카 RSS)
const GAME_NEWS_RSS = 'https://www.gamemeca.com/rss.php';

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim() : '';
};

// 사진 설명 "▲ 게임 화면 (사진: 게임사)" 은 요약에서 뺀다
const PHOTO_CAPTION = /▲[^)]*\)/g;

// 게임메카 기사 주소의 번호 (예: view.php?gid=1712345 → 1712345)
const articleId = (link) => link.match(/gid=(\d+)/)?.[1] ?? link.match(/(\d{5,})/)?.[1] ?? '';

export async function getGameNews(count = 20) {
  const res = await fetch(GAME_NEWS_RSS, {
    headers: { 'User-Agent': 'GamePick/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  const xml = await res.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const list = [];
  for (const item of items) {
    const link = decodeEntities(tag(item, 'link'));
    const title = cleanTitle(tag(item, 'title'));
    const id = articleId(link);
    if (!id || !title || isOffTopic(title)) continue;
    const html = decodeEntities(tag(item, 'description'));
    const text = squash(decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(PHOTO_CAPTION, ''));
    const photos = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
    list.push({
      id,
      title,
      url: link,
      image: tag(tag(item, 'image'), 'url') || photos[0] || '',
      photos: [...new Set(photos)].slice(0, 3),
      summary: cut(text, 160),
      lead: cut(text, 320),
      source: tag(item, 'source') || '게임메카',
      date: Math.floor(new Date(tag(item, 'pubDate')).getTime() / 1000),
    });
    if (list.length >= Math.min(Number(count) || 20, 30)) break;
  }
  return list;
}

// 앱스토어 한국 게임 순위 (매출·무료). 구글 플레이는 공개된 순위 API가 없다.
const CHARTS = { grossing: 'topgrossingapplications', free: 'topfreeapplications' };

export async function getMobileChart(kind = 'grossing', count = 10) {
  const feed = CHARTS[kind] ?? CHARTS.grossing;
  const size = Math.min(Math.max(Number(count) || 10, 1), 25);
  const { data } = await getJson(`https://itunes.apple.com/kr/rss/${feed}/limit=${size}/genre=6014/json`);
  return (data?.feed?.entry ?? []).map((entry, i) => {
    const icons = entry['im:image'] ?? [];
    const icon = icons[icons.length - 1]?.label ?? '';
    const link = [entry.link].flat()[0];
    return {
      rank: i + 1,
      id: entry.id?.attributes?.['im:id'],
      name: decodeEntities(entry['im:name']?.label ?? ''),
      developer: decodeEntities(entry['im:artist']?.label ?? ''),
      genre: entry.category?.attributes?.label ?? '',
      // 100px 아이콘 주소의 크기 부분을 바꾸면 더 큰 그림을 준다
      icon: icon.replace(/\/\d+x\d+bb\./, '/200x200bb.'),
      url: link?.attributes?.href ?? entry.id?.label ?? '',
    };
  });
}

const SORTS = new Set(['Savings', 'Price', 'Deal Rating', 'Reviews', 'Recent', 'Title']);

export async function getDeals(params) {
  const query = new URLSearchParams({ pageSize: '30', onSale: '1' });
  query.set('storeID', /^\d+$/.test(params.get('store') || '') ? params.get('store') : '1');
  query.set('sortBy', SORTS.has(params.get('sort')) ? params.get('sort') : 'Deal Rating');
  query.set('pageNumber', String(Math.max(Number(params.get('page')) || 0, 0)));
  const upper = Number(params.get('upper'));
  if (upper > 0) query.set('upperPrice', String(upper));
  const title = (params.get('title') || '').trim().slice(0, 60);
  if (title) query.set('title', title);

  const { data, headers } = await getJson(`${CHEAPSHARK}/deals?${query}`);
  return {
    totalPages: Number(headers.get('x-total-page-count')) || 1,
    deals: (Array.isArray(data) ? data : []).map((d) => ({
      id: d.dealID,
      title: d.title,
      steamAppID: d.steamAppID,
      salePrice: Number(d.salePrice),
      normalPrice: Number(d.normalPrice),
      savings: Math.round(Number(d.savings)),
      rating: d.steamRatingText,
      ratingPercent: Number(d.steamRatingPercent),
      metacritic: Number(d.metacriticScore),
      thumb: d.thumb,
      lastChange: d.lastChange,
    })),
  };
}
