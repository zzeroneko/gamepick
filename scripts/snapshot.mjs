// API가 안 될 때 쓸 데이터를 미리 받아 src/data/fallback 에 저장한다.
// 사용법: npm run snapshot (발표 전에 한 번 돌려 두면 된다)
import { readFile, writeFile } from 'node:fs/promises';
import { getDigest } from '../api/_lib/digest.js';
import {
  getDeals,
  getFeatured,
  getGameNews,
  getImages,
  getNews,
  getPrices,
} from '../api/_lib/upstream.js';

const games = JSON.parse(await readFile(new URL('../src/data/games.json', import.meta.url), 'utf8'));
const ids = games.filter((g) => g.steamAppId).map((g) => g.steamAppId);
const savedAt = Math.floor(Date.now() / 1000);

async function save(name, load) {
  try {
    const data = await load();
    const file = new URL(`../src/data/fallback/${name}.json`, import.meta.url);
    await writeFile(file, `${JSON.stringify({ savedAt, data })}\n`);
    console.log(`저장: ${name}`);
  } catch (err) {
    console.error(`실패: ${name} (${err.message})`);
    process.exitCode = 1;
  }
}

await save('featured', getFeatured);
await save('prices', () => getPrices(ids.join(',')));
await save('news', () => getNews(ids.join(','), 4));
await save('images', () => getImages(ids.join(',')));
await save('gamenews', () => getGameNews(20));
// Gemini 요약은 .env.local 에 GEMINI_API_KEY 가 있을 때만 저장한다
try {
  process.loadEnvFile(new URL('../.env.local', import.meta.url));
} catch {
  // .env.local 이 없으면 넘어간다
}
if (process.env.GEMINI_API_KEY) await save('digest', getDigest);
await save('deals', () => getDeals(new URLSearchParams({ pageSize: '60' })));
