# GamePick

게임 정보, Steam 할인, 신작·인기 순위, 게임 소식을 한곳에서 볼 수 있는 웹사이트입니다.

## 페이지

| 주소 | 내용 |
| --- | --- |
| `/` | 주목할 게임, 추천 게임, 할인, 최신 소식 |
| `/games` | 추천 게임 목록 (검색, 장르·플랫폼 필터, 정렬) |
| `/games/:id` | 게임 소개, Steam 가격·스크린샷·소식 |
| `/deals` | 추천 게임 할인 + 전체 Steam 할인 (검색, 정렬, 가격 필터) |
| `/releases` | Steam 신작, 최고 판매, 출시 예정 |
| `/news` | 추천 게임의 Steam 공지 |
| `/docs` | 프로젝트 문서 |

## 기술

- React 19, React Router, Vite
- Vercel Functions (`api/`): Steam·CheapShark API를 서버에서 대신 호출 (브라우저 CORS 문제 해결, 캐시)
- API 키가 필요 없는 공개 API만 사용

| 데이터 | 출처 |
| --- | --- |
| 신작·인기·특별 할인, 원화 가격, 게임 상세 | Steam Store API |
| 게임 소식 | Steam News API (`ISteamNews/GetNewsForApp`) |
| 전체 할인 목록 | [CheapShark API](https://apidocs.cheapshark.com/) |
| 추천 게임 목록·소개 | `src/data/games.json` (직접 작성) |

API에 연결할 수 없을 때는 `src/data/fallback/`에 저장해 둔 데이터를 보여 주고 화면에 안내를 띄웁니다.

## 실행

```bash
npm install
npm run dev        # http://localhost:5173 (개발 서버가 /api 도 같이 처리)
npm run build
npm run snapshot   # API 데이터를 받아 src/data/fallback 갱신
```

## 폴더 구조

```
api/                Vercel 함수 (steam.js, deals.js)
  _lib/upstream.js  외부 API 호출
scripts/snapshot.mjs
src/
  components/       Layout, 카드, 로딩·오류 표시
  pages/            페이지별 컴포넌트
  lib/              API 호출, 포맷, 게임 목록 필터
  data/             games.json, fallback/
  styles/
```
