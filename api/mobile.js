import { getMobileChart } from './_lib/upstream.js';

// /api/mobile?chart=grossing|free : 앱스토어 한국 게임 순위
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  try {
    const data = await getMobileChart(params.get('chart'), params.get('count'));
    return new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 's-maxage=3600, stale-while-revalidate=7200',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
