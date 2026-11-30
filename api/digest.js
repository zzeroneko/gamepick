import { getDigest } from './_lib/digest.js';

// /api/digest : Gemini가 만든 오늘의 이슈·기사 분류·공지 요약.
// CDN이 하루 동안 응답을 저장해서 Gemini는 하루 1번 정도만 불린다.
export async function GET() {
  try {
    return new Response(JSON.stringify(await getDigest()), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 's-maxage=86400, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    // 키가 없거나 호출이 실패하면 요약 없이 보여 주도록 빈 결과를 짧게만 저장한다
    return new Response(JSON.stringify({ error: err.message }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 's-maxage=600' },
    });
  }
}
