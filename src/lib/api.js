import fallbackDeals from '../data/fallback/deals.json';
import fallbackFeatured from '../data/fallback/featured.json';
import fallbackGameNews from '../data/fallback/gamenews.json';
import fallbackImages from '../data/fallback/images.json';
import fallbackMobile from '../data/fallback/mobile.json';
import fallbackNews from '../data/fallback/news.json';
import fallbackPrices from '../data/fallback/prices.json';

// 인터넷이나 API가 안 될 때 보여 줄, 미리 받아 둔 데이터 (npm run snapshot)
const fallbacks = {
  featured: fallbackFeatured,
  prices: fallbackPrices,
  news: fallbackNews,
  deals: fallbackDeals,
  images: fallbackImages,
  gamenews: fallbackGameNews,
  mobile: fallbackMobile,
};

const cache = new Map();

// &amp;#039; 처럼 두 번 감싼 것까지 푼다
function decodeText(text) {
  const box = document.createElement('textarea');
  let out = text;
  for (let i = 0; i < 3; i++) {
    box.innerHTML = out;
    if (box.value === out) break;
    out = box.value;
  }
  return out;
}

async function request(path) {
  if (cache.has(path)) return cache.get(path);
  const res = await fetch(path);
  if (!res.ok) throw new Error(`요청 실패 (${res.status})`);
  const data = await res.json();
  cache.set(path, data);
  return data;
}

// 실패하면 저장된 데이터로 바꾸고 offline 표시를 붙인다
async function withFallback(path, key) {
  try {
    return { data: await request(path), offline: false };
  } catch (err) {
    const saved = fallbacks[key];
    if (saved?.data) return { data: saved.data, offline: true, savedAt: saved.savedAt };
    throw err;
  }
}

export const fetchFeatured = () => withFallback('/api/steam?type=featured', 'featured');

export const fetchPrices = (appids) =>
  withFallback(`/api/steam?type=prices&appids=${appids.join(',')}`, 'prices');

export const fetchImages = (appids) =>
  withFallback(`/api/steam?type=images&appids=${appids.join(',')}`, 'images');

// 예전에 저장한 데이터는 id가 기사 주소이고 제목의 &amp; 등이 풀리지 않았다. 지금 형식으로 맞춘다.
const toArticle = (item) => ({
  ...item,
  id: /^\d+$/.test(item.id) ? item.id : (String(item.url).match(/gid=(\d+)/)?.[1] ?? String(item.id)),
  title: decodeText(item.title),
  summary: decodeText(item.summary ?? ''),
});

export async function fetchGameNews() {
  const result = await withFallback('/api/news', 'gamenews');
  return { ...result, data: result.data.map(toArticle) };
}

// 매출·무료 순위를 함께 받는다. 저장본은 두 순위를 한 파일에 담았다.
export async function fetchMobile() {
  try {
    const [grossing, free] = await Promise.all([
      request('/api/mobile?chart=grossing&count=10'),
      request('/api/mobile?chart=free&count=10'),
    ]);
    return { data: { grossing, free }, offline: false };
  } catch (err) {
    const saved = fallbacks.mobile;
    if (saved?.data) return { data: saved.data, offline: true, savedAt: saved.savedAt };
    throw err;
  }
}

export async function fetchNews(appids, count = 5) {
  const result = await withFallback(
    `/api/steam?type=news&appids=${appids.join(',')}&count=${count}`,
    'news',
  );
  if (result.offline) {
    const wanted = new Set(appids);
    result.data = result.data.filter((item) => wanted.has(item.appid));
  }
  return result;
}

export async function fetchApp(appid) {
  return { data: await request(`/api/steam?type=app&appid=${appid}`), offline: false };
}

export async function fetchDeals(options) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) {
    if (value !== '' && value != null) query.set(key, value);
  }
  try {
    return { data: await request(`/api/deals?${query}`), offline: false };
  } catch (err) {
    // 저장된 할인 목록은 한 벌뿐이라 검색어·가격은 화면에서 거른다
    const saved = fallbacks.deals;
    if (!saved?.data) throw err;
    const title = (options.title || '').toLowerCase();
    const upper = Number(options.upper) || Number.POSITIVE_INFINITY;
    const deals = saved.data.deals.filter(
      (d) => d.title.toLowerCase().includes(title) && d.salePrice <= upper,
    );
    return { data: { deals, totalPages: 1 }, offline: true, savedAt: saved.savedAt };
  }
}
