import { getDeals } from './_lib/upstream.js';

// /api/deals?sort=price&upper=10000&title=&page=0 (Steam 한국 상점 할인 검색)
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  try {
    const body = await getDeals(params);
    return new Response(JSON.stringify(body), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 's-maxage=900, stale-while-revalidate=3600',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
