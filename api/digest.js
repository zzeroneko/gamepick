import { getDigest } from './_lib/digest.js';

// /api/digest : 오늘의 이슈·기사 분류·공지 요약
export async function GET() {
  try {
    return new Response(JSON.stringify(await getDigest()), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 's-maxage=86400, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    // 실패한 결과는 짧게만 저장한다
    return new Response(JSON.stringify({ error: err.message }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 's-maxage=600' },
    });
  }
}
