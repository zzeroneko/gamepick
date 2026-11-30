import { getApp, getFeatured, getImages, getNews, getPrices } from './_lib/upstream.js';

const json = (body, status = 200, maxAge = 600) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? `s-maxage=${maxAge}, stale-while-revalidate=3600` : 'no-store',
    },
  });

// /api/steam?type=featured | prices&appids=1,2 | images&appids=1,2 | app&appid=1 | news&appids=1,2&count=5[&full=1]
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  try {
    switch (params.get('type')) {
      case 'featured':
        return json(await getFeatured());
      case 'prices':
        return json(await getPrices(params.get('appids')));
      case 'images':
        return json(await getImages(params.get('appids')), 200, 86400);
      case 'app':
        return json(await getApp(params.get('appid')), 200, 3600);
      case 'news':
        return json(
          await getNews(params.get('appids'), params.get('count'), params.get('full') === '1'),
          200,
          1800,
        );
      default:
        return json({ error: 'unknown type' }, 400);
    }
  } catch (err) {
    return json({ error: err.message }, 502);
  }
}
