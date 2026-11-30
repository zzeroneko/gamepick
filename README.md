# GamePick

게임 정보, Steam 할인·신작·최고 판매, 게임 소식을 한곳에서 볼 수 있는 웹사이트입니다.

## 페이지

| 주소 | 내용 |
| --- | --- |
| `/` | 오늘의 이슈 3줄, 인기 게임, 지금 할인, 게임 뉴스, 출시 예정 기대작 |
| `/games` | 게임 목록 (검색, 장르·플랫폼·출시 여부 필터, 정렬) |
| `/games/:id` | 게임 소개, 공식 사이트·상점 링크. Steam 게임은 가격·스크린샷·공지, 그 밖의 게임은 요금 방식과 관련 뉴스 |
| `/store` | 할인(추천 게임 할인 + Steam 한국 상점 전체 할인: 검색, 정렬, 가격 필터, 원화), 신작, 최고 판매 탭 |
| `/news` | 국내 게임 뉴스(분류별), 추천 게임의 Steam 공식 공지 |
| `/news/:id` | 게임 뉴스 상세 (Gemini 짧은 요약, 게임메카 원문 앞부분, 관련 게임) |
| `/news/notice/:appid/:gid` | Steam 공지 상세 (Gemini 짧은 요약, 영상·상점 칸) |
| `/docs` | 프로젝트 문서 |

## 기술

- React 19, React Router, Vite
- 화면: 모든 페이지 머리글에 게임 찾기(이름·줄임말)와 밝은·어두운 테마 버튼. 메뉴는 좁은 화면에서 아래 탭 막대로 바뀜
- 글꼴: Pretendard, Barlow Condensed (npm 패키지로 함께 배포)
- Vercel Functions (`api/`): Steam·게임메카 RSS를 서버에서 대신 호출 (브라우저 CORS 문제 해결, 캐시)
- 뉴스 분류: 기사 제목으로 직접 학습한 나이브 베이즈 모델 (`scripts/train.mjs`, 브라우저에서 실행)
- Gemini (`/api/digest`): 하루 한 번 홈의 오늘의 이슈 3줄, 기사 분류·요약, 인기 게임 공지 요약(글이 짧은 공지는 제외). 키가 없으면 이 기능만 빠지고 나머지는 그대로 동작
- Steam·게임메카 데이터는 키가 필요 없는 공개 주소에서 받음

| 데이터 | 출처 |
| --- | --- |
| 신작·최고 판매·특별 할인, 원화 가격, 게임 상세 | Steam Store API |
| 게임 공지 (한국어 우선) | Steam 이벤트 (`events/ajaxgetadjacentpartnerevents`) |
| 게임 뉴스 | [게임메카](https://www.gamemeca.com/) RSS |
| 게임 이미지 | `games.json`의 `image`. Steam 게임은 가로 920px 헤더 이미지, Steam에 없는 게임은 공식 사이트·상점 이미지 주소를 직접 적음. `image`가 비어 있는 Steam 게임은 `npm run snapshot`이 Steam Store API(`appdetails`)에서 받아 채움 |
| 전체 할인 목록 | Steam 한국 상점 검색 (`search/results`, 할인 중인 게임) |
| 추천 게임 목록·소개·요금·상점 주소 | `src/data/games.json` (직접 작성. 에픽게임즈 상점과 Google Play는 한국 페이지 주소) |

API에 연결할 수 없을 때는 `src/data/fallback/`에 저장해 둔 데이터를 보여 주고 화면에 안내를 띄웁니다.

## Gemini 키 설정

- 로컬: `.env.example`을 `.env.local`로 복사하고 `GEMINI_API_KEY`를 넣는다 (`.env.local`은 커밋되지 않음)
- Vercel: Project Settings → Environment Variables에 `GEMINI_API_KEY`를 추가하고 다시 배포한다
- 모델은 `GEMINI_MODEL`로 바꿀 수 있다 (비워 두면 `gemini-flash-latest`)

## 배포 (Vercel)

- Framework Preset은 Vite, 빌드 명령 `npm run build`, 출력 폴더 `dist`
- `api/`의 파일은 서버 함수가 되고(`_lib/`는 제외), `vercel.json`이 나머지 주소를 `index.html`로 돌려 새로고침해도 페이지가 열린다
- 응답은 Vercel CDN에 저장된다 (Steam 10분~1일, 뉴스·할인 15분, Gemini 요약 하루)

## 실행

```bash
npm install
npm run dev        # http://localhost:5173 (개발 서버가 /api 도 같이 처리)
npm run build
npm run snapshot   # API 데이터를 받아 src/data/fallback 갱신, 이미지가 비어 있는 게임은 주소를 games.json에 적음
npm run train      # data/headlines.tsv 로 뉴스 분류 모델 학습 → src/data/classifier.json
```

## 폴더 구조

```
api/                Vercel 함수 (steam.js, deals.js, news.js, digest.js)
  _lib/upstream.js  외부 API 호출
  _lib/text.js      글자 정리, 짧은 공지 거르기
  _lib/digest.js    Gemini 요약·분류
data/headlines.tsv  분류 모델 학습 데이터 (분류<Tab>기사 제목)
scripts/            snapshot.mjs, train.mjs
src/
  components/       Layout, 게임 찾기, 옆으로 넘기는 줄, 카드, 탭, Gemini 요약 상자, 로딩·오류 표시
  pages/            페이지별 컴포넌트 (docs/: 접근성 체크리스트, 흐름도)
  lib/              API 호출, 포맷, 게임 검색·필터, 뉴스 분류, 공지 본문 해석, 테마
  data/             games.json, classifier.json, fallback/
  styles/           tokens(색·글꼴·간격), base, layout, components, pages, docs
```
