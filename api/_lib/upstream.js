// Steam·CheapShark 요청을 모아 둔 곳. 브라우저에서 바로 부르면 CORS에 막혀서 서버에서 대신 받는다.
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
export async function getNews(appids, count = 5) {
  const ids = toIds(appids).slice(0, 12);
  const size = Math.min(Math.max(Number(count) || 5, 1), 10);
  const results = await Promise.allSettled(
    ids.map((id) =>
      getJson(
        `${STEAM_SITE}/events/ajaxgetadjacentpartnerevents/?appid=${id}&count_before=0&count_after=${size}&lang_list=4_0`,
      ),
    ),
  );
  const items = [];
  results.forEach((result, i) => {
    if (result.status !== 'fulfilled') return;
    for (const event of result.value.data?.events ?? []) {
      const body = event.announcement_body ?? {};
      items.push({
        id: event.gid,
        appid: Number(ids[i]),
        title: body.headline || event.event_name,
        url: `https://store.steampowered.com/news/app/${ids[i]}/view/${event.gid}`,
        contents: (body.body ?? '').slice(0, 600),
        korean: body.language === 4,
        date: body.posttime ?? event.rtime32_start_time,
      });
    }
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

export async function getGameNews(count = 20) {
  const res = await fetch(GAME_NEWS_RSS, {
    headers: { 'User-Agent': 'GamePick/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  const xml = await res.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.slice(0, Math.min(Number(count) || 20, 30)).map((item) => {
    const link = tag(item, 'link');
    return {
      id: link,
      title: tag(item, 'title'),
      url: link,
      image: tag(tag(item, 'image'), 'url'),
      summary: tag(item, 'description')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/<[^>]+>/g, ' ')
        .replace(/▲[^)]*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160),
      source: tag(item, 'source') || '게임메카',
      date: Math.floor(new Date(tag(item, 'pubDate')).getTime() / 1000),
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
