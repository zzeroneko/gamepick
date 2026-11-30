// API가 안 될 때 쓸 데이터를 미리 받아 src/data/fallback 에 저장하고,
// 거의 바뀌지 않는 게임 이미지 주소는 src/data/games.json 에 적어 둔다.
// 사용법: npm run snapshot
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

const gamesFile = new URL('../src/data/games.json', import.meta.url);
const games = JSON.parse(await readFile(gamesFile, 'utf8'));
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

// image 가 비어 있는 Steam 게임에만 헤더 이미지 주소를 적는다. 이미 적어 둔 주소는 건드리지 않는다.
async function saveImages() {
  try {
    const images = await getImages(ids.join(','));
    let count = 0;
    for (const game of games) {
      const url = images[game.steamAppId];
      if (!url || game.image) continue;
      game.image = url;
      count++;
    }
    await writeFile(gamesFile, `${JSON.stringify(games, null, 2)}\n`);
    console.log(`저장: 게임 이미지 주소 ${count}개`);
  } catch (err) {
    console.error(`실패: 게임 이미지 (${err.message})`);
    process.exitCode = 1;
  }
}

await save('featured', getFeatured);
await save('prices', () => getPrices(ids.join(',')));
await save('news', () => getNews(ids.join(','), 4));
await saveImages();
await save('gamenews', () => getGameNews(20));
// Gemini 요약은 .env.local 에 GEMINI_API_KEY 가 있을 때만 저장한다
try {
  process.loadEnvFile(new URL('../.env.local', import.meta.url));
} catch {
  // .env.local 이 없으면 넘어간다
}
if (process.env.GEMINI_API_KEY) await save('digest', getDigest);
await save('deals', () => getDeals(new URLSearchParams({ page: '0' })));
