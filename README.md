# GamePick

게임 정보, Steam 할인, 신작·인기 순위, 게임 소식을 한곳에서 볼 수 있는 웹사이트입니다.

## 페이지

| 주소 | 내용 |
| --- | --- |
| `/` | Steam 최고 판매 배너, 인기 게임, 출시 예정 기대작, 게임 뉴스, 특별 할인 |
| `/games` | 게임 목록 (검색, 장르·플랫폼·출시 여부 필터, 정렬) |
| `/games/:id` | 게임 소개, Steam 가격·스크린샷·소식 |
| `/deals` | 추천 게임 할인 + Steam 한국 상점 전체 할인 (검색, 정렬, 가격 필터, 원화) |
| `/releases` | Steam 신작, 최고 판매, 출시 예정(기대작 + Steam) |
| `/news` | 국내 게임 뉴스(분류별), 추천 게임의 Steam 공식 공지 |
| `/news/:id` | 게임 뉴스 상세 (Gemini 3줄 요약, 게임메카 원문 앞부분, 관련 게임) |
| `/news/notice/:appid/:gid` | Steam 공지 상세 |
| `/docs` | 프로젝트 문서 |

## 기술

- React 19, React Router, Vite
- Vercel Functions (`api/`): Steam·게임메카 RSS를 서버에서 대신 호출 (브라우저 CORS 문제 해결, 캐시)
- 뉴스 분류: 기사 제목으로 직접 학습한 나이브 베이즈 모델 (`scripts/train.mjs`, 브라우저에서 실행)
- Gemini (`/api/digest`): 하루 한 번 오늘의 게임 이슈 3줄, 기사 분류·거르기·3줄 요약, 인기 게임 공지 요약(글이 짧은 공지는 제외). 키가 없으면 이 기능만 빠지고 나머지는 그대로 동작
- API 키가 필요 없는 공개 API만 사용

| 데이터 | 출처 |
| --- | --- |
| 신작·인기·특별 할인, 원화 가격, 게임 상세 | Steam Store API |
| 추천 게임 공지 (한국어 우선) | Steam 이벤트 (`events/ajaxgetadjacentpartnerevents`) |
| 게임 뉴스 | [게임메카](https://www.gamemeca.com/) RSS |
| 게임 헤더 이미지 | Steam Store API (`appdetails`), Steam에 없는 게임은 Epic 상점 이미지 |
| 전체 할인 목록 | Steam 한국 상점 검색 (`search/results`, 할인 중인 게임) |
| 추천 게임 목록·소개 | `src/data/games.json` (직접 작성) |

API에 연결할 수 없을 때는 `src/data/fallback/`에 저장해 둔 데이터를 보여 주고 화면에 안내를 띄웁니다.

## Gemini 키 설정

- 로컬: `.env.example`을 `.env.local`로 복사하고 `GEMINI_API_KEY`를 넣는다 (`.env.local`은 커밋되지 않음)
- Vercel: Project Settings → Environment Variables에 `GEMINI_API_KEY`를 추가하고 다시 배포한다

## 실행

```bash
npm install
npm run dev        # http://localhost:5173 (개발 서버가 /api 도 같이 처리)
npm run build
npm run snapshot   # API 데이터를 받아 src/data/fallback 갱신
npm run train      # data/headlines.tsv 로 뉴스 분류 모델 학습 → src/data/classifier.json
```

## 폴더 구조

```
api/                Vercel 함수 (steam.js, deals.js, news.js, digest.js)
  _lib/upstream.js  외부 API 호출
  _lib/text.js      글자 정리, 불필요한 기사·공지 거르기
  _lib/digest.js    Gemini 요약·분류
data/headlines.tsv  분류 모델 학습 데이터 (분류<Tab>기사 제목)
scripts/            snapshot.mjs, train.mjs
src/
  components/       Layout, 카드, 로딩·오류 표시
  pages/            페이지별 컴포넌트
  lib/              API 호출, 포맷, 게임 목록 필터
  data/             games.json, classifier.json, fallback/
  styles/
```
