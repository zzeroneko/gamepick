import { getGameNews } from './_lib/upstream.js';

// /api/news : 국내 게임 뉴스 최신 20개
export async function GET() {
  try {
    return new Response(JSON.stringify(await getGameNews(20)), {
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
