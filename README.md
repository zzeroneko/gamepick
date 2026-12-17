# GamePick

게임 정보, Steam 할인, 게임 뉴스를 한곳에서 보는 사이트입니다.

https://gamepick.zzeroneko.vercel.app

## 기능

- 홈: 오늘의 이슈 3줄, 인기 게임, 지금 할인, 게임 뉴스, 출시 예정작
- 게임: 이름·줄임말 검색, 장르와 플랫폼 필터, 게임별 상점 링크
- 상점: Steam 한국 상점의 할인, 신작, 최고 판매
- 소식: 게임메카 뉴스와 Steam 공지, Gemini로 만든 짧은 요약
- 문서(`/docs`): 접근성 체크리스트, 흐름도, 기능별 함수 설명

## 만든 방법

- React 19, React Router, Vite로 만들고 Vercel에 배포했습니다.
- `api/`의 Vercel 함수가 Steam API와 게임메카 RSS를 대신 받아 옵니다. 브라우저에서 바로 부르면 CORS에 막히기 때문입니다.
- 뉴스 분류는 기사 제목 600개로 직접 학습한 나이브 베이즈 모델을 씁니다.
- Gemini는 하루에 한 번만 부릅니다. 키가 없으면 요약만 빠집니다.
- API를 받지 못하면 `src/data/fallback`에 저장해 둔 데이터를 보여 줍니다.
- 게임 목록과 소개는 `src/data/games.json`에 직접 적었습니다.

뉴스 출처: [게임메카](https://www.gamemeca.com/)

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
npm run snapshot   # 예비 데이터(src/data/fallback) 갱신
npm run train      # data/headlines.tsv로 뉴스 분류 모델 다시 학습
```

Gemini 요약을 쓰려면 `.env.example`을 `.env.local`로 복사하고 `GEMINI_API_KEY`를 넣습니다. Vercel에서는 같은 이름의 환경 변수로 넣습니다.
