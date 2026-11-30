// Steam·CheapShark 요청을 모아 둔 곳. 브라우저에서 바로 부르면 CORS에 막혀서 서버에서 대신 받는다.
const STEAM_STORE = 'https://store.steampowered.com/api';
const STEAM_API = 'https://api.steampowered.com';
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
  const pick = (key) => data?.[key]?.items ?? [];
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

export async function getNews(appids, count = 5) {
  const ids = toIds(appids).slice(0, 12);
  const size = Math.min(Math.max(Number(count) || 5, 1), 10);
  const results = await Promise.allSettled(
    ids.map((id) =>
      getJson(
        `${STEAM_API}/ISteamNews/GetNewsForApp/v2/?appid=${id}&count=${size}&maxlength=400&format=json`,
      ),
    ),
  );
  const items = [];
  results.forEach((result, i) => {
    if (result.status !== 'fulfilled') return;
    for (const item of result.value.data?.appnews?.newsitems ?? []) {
      items.push({
        id: item.gid,
        appid: Number(ids[i]),
        title: item.title,
        url: item.url,
        contents: item.contents,
        feed: item.feedlabel,
        date: item.date,
      });
    }
  });
  return items.sort((a, b) => b.date - a.date);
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
