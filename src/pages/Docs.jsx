import digestSrc from '../../api/_lib/digest.js?raw';
import textSrc from '../../api/_lib/text.js?raw';
import upstreamSrc from '../../api/_lib/upstream.js?raw';
import steamSrc from '../../api/steam.js?raw';
import trainSrc from '../../scripts/train.mjs?raw';
import cardsSrc from '../components/Cards.jsx?raw';
import layoutSrc from '../components/Layout.jsx?raw';
import searchBoxSrc from '../components/SearchBox.jsx?raw';
import shelfSrc from '../components/Shelf.jsx?raw';
import tabsSrc from '../components/Tabs.jsx?raw';
import apiSrc from '../lib/api.js?raw';
import { LABELS, modelInfo } from '../lib/classify';
import formatSrc from '../lib/format.js?raw';
import gamesSrc from '../lib/games.js?raw';
import naiveBayesSrc from '../lib/naiveBayes.js?raw';
import newsSrc from '../lib/news.js?raw';
import noticeSrc from '../lib/notice.js?raw';
import { snippet } from '../lib/snippet';
import useAsyncSrc from '../lib/useAsync.js?raw';
import storedSrc from '../lib/useStoredState.js?raw';
import { usePageTitle } from '../lib/usePageTitle';
import themeSrc from '../lib/useTheme.js?raw';
import { CHECKLIST, NA, NO, OK } from './docs/checklist';
import { DataFlow, UserFlow } from './docs/Flowchart';
import gamesPageSrc from './Games.jsx?raw';
import storeSrc from './Store.jsx?raw';
import '../styles/docs.css';

// 기능별 함수 설명. 코드는 실제 소스 파일에서 잘라 와서 항상 최신이다.
const FUNCTIONS = [
  {
    group: '외부 데이터 받기 (서버)',
    items: [
      {
        name: 'getJson(url)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'async function getJson'),
        role: '외부 API에 요청을 보내고 JSON을 받는 공통 함수.',
        when: 'getFeatured, getPrices, getApp, getNews, getDeals가 외부 주소를 부를 때마다.',
        how: '8초 안에 답이 없으면 요청을 끊고(AbortSignal.timeout), 상태 코드가 200번대가 아니면 오류를 던진다.',
        result: '받은 JSON을 돌려준다.',
      },
      {
        name: 'getFeatured()',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getFeatured'),
        role: 'Steam 한국 상점의 특별 할인, 신작, 최고 판매 목록을 받는다.',
        when: '홈의 "지금 할인"과 상점 페이지의 신작·최고 판매 탭이 /api/steam?type=featured를 요청할 때.',
        how: 'cc=kr(원화), l=koreana(한국어)로 featuredcategories를 부르고, 필요한 세 목록만 골라 이름을 바꾼다. 목록이 없으면 빈 배열로 채운다.',
        result: '{ specials, newReleases, topSellers } 객체.',
      },
      {
        name: 'getNews(appids, count, full)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getNews'),
        role: '추천 게임들이 Steam에 올린 공식 공지를 한 번에 모아 최신순으로 정리한다.',
        when: '소식 페이지의 "게임 공지" 탭과 게임 상세 페이지가 공지를 요청할 때.',
        how: '게임마다 Steam 이벤트 목록을 동시에 부른다(Promise.allSettled). lang_list=4_0으로 한국어 공지가 있으면 한국어를, 없으면 영어를 받는다. 핫픽스·점검 연장 같은 짧은 알림(isMinorNotice)은 빼고 게임마다 count개만 남긴다. 목록에는 본문 앞 800자만, 공지 상세(full)에는 본문 전체를 보낸다. 한 게임이 실패해도 나머지 공지는 살린다.',
        result: '날짜가 최신인 것부터 정렬한 공지 배열. 영어 공지에는 korean: false가 붙어 화면에 "영문" 표시가 나온다.',
      },
      {
        name: 'getGameNews(count, withBody)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getGameNews'),
        role: '국내 게임 뉴스 사이트(게임메카)의 RSS를 읽어 기사 목록으로 바꾼다.',
        when: '홈의 "게임 뉴스"와 소식 페이지의 "게임 뉴스" 탭이 /api/news를 요청할 때.',
        how: 'RSS(XML) 글에서 정규식으로 item마다 제목, 링크, 썸네일, 날짜를 꺼낸다. 제목의 &amp;#039; 같은 문자는 decodeEntities로 푼다. 본문은 태그와 사진 설명(▲ …)을 지운 뒤 문장 끝에서 잘라 카드용 요약(160자)과 상세 페이지용 요약(320자)을 만든다. Gemini 요약에 쓸 때(withBody)만 본문 앞 1200자를 더 담는다. 기사 전문은 옮기지 않고 상세 페이지에서 게임메카 기사 페이지를 그대로 띄운다.',
        result: '{ id, title, url, image, summary, lead, source, date } 배열. id는 기사 번호라 /news/기사번호 주소로 상세 페이지를 연다.',
      },
      {
        name: 'getDeals(params)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getDeals'),
        role: 'Steam 한국 상점에서 할인 중인 게임을 검색한다.',
        when: '상점 페이지의 할인 탭이 /api/deals?sort=&upper=&title=&page= 를 요청할 때.',
        how: 'Steam 검색(specials=1, cc=kr)에 검색어(term), 정렬(sort_by), 최대 가격(maxprice), 시작 위치(start)를 넣어 부른다. 답이 HTML 조각이라 parseDealRow가 줄마다 appid·제목·가격·할인율·평가를 뽑는다.',
        result: '{ totalPages, deals: [{ id, title, salePrice, normalPrice, savings, rating, ratingPercent, released, thumb }] }. 가격은 원화(× 100).',
      },
      {
        name: 'decodeEntities(text)',
        file: 'api/_lib/text.js',
        code: snippet(textSrc, 'export function decodeEntities'),
        role: '&amp;, &#039; 같은 HTML 문자 표기를 원래 글자로 되돌린다.',
        when: 'getGameNews와 getNews가 제목과 본문을 정리할 때.',
        how: 'RSS 제목은 "&amp;#039;"처럼 두 번 감싸여 오는 경우가 있어, 글이 더 바뀌지 않을 때까지(최대 3번) 되풀이해 푼다. 숫자 표기(&#39;, &#x27;)와 이름 표기(&amp;, &quot;)를 모두 처리한다.',
        result: "'키마' 처럼 사람이 읽는 글자.",
      },
      {
        name: 'getDigest()',
        file: 'api/_lib/digest.js',
        code: snippet(digestSrc, 'export async function getDigest'),
        role: 'Gemini에게 오늘의 게임 뉴스와 추천 게임 공지를 읽혀 이슈 3줄, 기사 분류·요약, 공지 요약을 받는다.',
        when: '/api/digest 가 불릴 때. 응답을 CDN이 하루(s-maxage=86400) 저장하므로 Gemini는 하루 1번 정도만 불린다.',
        how: '뉴스 20개(본문 앞 1200자)와 홈 인기 게임의 최근 Steam 공지 4개씩을 받아 한 번의 요청(프롬프트)으로 묶는다. JSON으로만 답하게 하고, 받은 결과에서 실제로 있는 기사·공지 id와 정해진 분류 기호만 남긴다(sanitize). 글자가 300자보다 적은 공지(대부분 이미지인 공지 포함)는 요약할 필요가 없어 보내지 않는다. API 키(GEMINI_API_KEY)는 Vercel 환경 변수에만 둔다.',
        result: '{ date, issues, categories, summaries(기사 요약 1~3줄), notices(공지 요약 1~3줄) }. 키가 없거나 실패하면 503을 돌려주고, 화면은 요약 없이 학습한 모델의 분류만 쓴다.',
      },
      {
        name: 'GET(request)',
        file: 'api/steam.js',
        code: snippet(steamSrc, 'export async function GET'),
        role: 'Vercel 서버 함수의 입구. 브라우저 요청을 받아 알맞은 함수로 넘긴다.',
        when: '브라우저가 /api/steam?type=... 주소를 부를 때.',
        how: 'type 값에 따라 getFeatured·getPrices·getImages·getApp·getNews 중 하나를 고른다. 성공하면 Vercel이 10분~1시간 동안 결과를 저장하도록 Cache-Control을 붙이고, 실패하면 502를 돌려준다.',
        result: 'JSON 응답. 같은 요청이 다시 오면 외부 API를 부르지 않고 저장된 응답이 나간다.',
      },
    ],
  },
  {
    group: '데이터 불러오기 (화면)',
    items: [
      {
        name: 'withFallback(path, key)',
        file: 'src/lib/api.js',
        code: snippet(apiSrc, 'async function withFallback'),
        role: '실시간 데이터를 받다가 실패하면 미리 저장해 둔 데이터로 바꿔 준다.',
        when: 'fetchFeatured, fetchPrices, fetchImages, fetchGameNews, fetchNews가 부를 때.',
        how: 'request로 요청하고, 오류가 나면 src/data/fallback에 저장된 데이터가 있는지 본다.',
        result: '{ data, offline } 객체. 저장 데이터를 쓰면 offline이 true이고 저장한 시각(savedAt)이 함께 온다. 둘 다 없으면 오류를 그대로 던진다.',
      },
      {
        name: 'useAsync(load, deps)',
        file: 'src/lib/useAsync.js',
        code: snippet(useAsyncSrc, 'export function useAsync'),
        role: '데이터를 불러오는 동안의 로딩·오류·결과 상태를 관리하는 React 훅.',
        when: '데이터가 필요한 모든 페이지가 처음 그려질 때, deps 값이 바뀔 때, "다시 시도"를 누를 때.',
        how: 'useEffect 안에서 load 함수를 부른다. 결과가 오기 전에 페이지를 떠나면 alive를 false로 바꿔 지난 결과가 화면에 들어오지 않게 한다.',
        result: '{ loading, error, result, reload }. 화면은 이 값에 따라 로딩 표시, 오류 상자, 목록 중 하나를 그린다.',
      },
    ],
  },
  {
    group: '목록 거르기와 표시',
    items: [
      {
        name: 'filterGames(list, filters)',
        file: 'src/lib/games.js',
        code: snippet(gamesSrc, 'export function filterGames'),
        role: '추천 게임 목록을 검색어·플랫폼·장르·출시 여부로 거르고 정렬한다.',
        when: '게임 페이지에서 검색 칸에 글자를 치거나 필터·정렬을 바꿀 때마다.',
        how: '한글 제목, 영어 제목, 줄임말(aliases), 개발사를 합친 글(searchText)에 검색어가 들어 있는지 본다. 출시 예정 게임(upcoming)은 출시 여부 필터로 따로 고를 수 있다. 정렬은 출시 연월(releaseKey, 연도만 있으면 그해 맨 뒤) 글자 비교나 한국어 이름순(localeCompare)으로 한다.',
        result: '조건에 맞는 게임 배열. 개수는 "n개 게임"으로 함께 보여 준다.',
      },
      {
        name: 'update(key, value)',
        file: 'src/pages/Games.jsx',
        code: snippet(gamesPageSrc, 'const update ='),
        role: '필터 값을 주소창의 ?q=…&genre=… 에 적는다.',
        when: '게임 페이지의 검색 칸, 장르, 정렬, 플랫폼을 바꿀 때.',
        how: '값이 있으면 넣고 비어 있으면 지운다. replace로 바꿔서 뒤로 가기 기록이 쌓이지 않게 했다.',
        result: '주소가 바뀌면 화면이 다시 그려져 목록이 바로 걸러진다. 새로고침하거나 주소를 보내도 같은 결과가 나온다.',
      },
      {
        name: 'formatWon(cents)',
        file: 'src/lib/format.js',
        code: snippet(formatSrc, 'export function formatWon'),
        role: 'Steam 가격을 "16,500원" 형태의 글자로 바꾼다.',
        when: '가격을 보여 주는 Price 컴포넌트가 그려질 때.',
        how: 'Steam은 원화에도 100을 곱한 값(1650000)을 보내므로 100으로 나누고, toLocaleString으로 쉼표를 넣는다. 0이면 "무료"로 바꾼다.',
        result: '화면에 쓸 가격 글자.',
      },
      {
        name: 'cleanNewsText(text)',
        file: 'src/lib/format.js',
        code: snippet(formatSrc, 'export function cleanNewsText'),
        role: 'Steam 공지 본문에서 꾸밈 기호를 지워 읽을 수 있는 글로 만든다.',
        when: '소식 카드(NewsCard)에 공지 앞부분을 보여 줄 때.',
        how: '역슬래시가 붙은 대괄호(\\[)는 글자로 남기고, 이미지 자리표시자({STEAM_CLAN_IMAGE}), [b] 같은 BBCode, HTML 태그, 주소를 지운다. &amp; 같은 문자를 되돌린 뒤 공백을 하나로 줄인다.',
        result: '두 줄까지만 보이는 요약 글.',
      },
      {
        name: 'Price({ price, isFree })',
        file: 'src/components/Cards.jsx',
        code: snippet(cardsSrc, 'export function Price'),
        role: '정가, 할인율, 할인가를 한 묶음으로 그리는 컴포넌트.',
        when: '게임 카드, Steam 카드, 할인 목록, 게임 상세의 가격 칸.',
        how: 'Steam의 두 가지 가격 형식(initial/final, original_price/final_price)을 모두 받는다. 할인 중일 때만 "-50%"와 지운 정가를 함께 보여 준다.',
        result: '가격 표시 span. 지운 정가는 화면 낭독기에 "정가 …원"으로 읽힌다.',
      },
    ],
  },
  {
    group: '사용자 조작',
    items: [
      {
        name: 'searchGames(query, limit)',
        file: 'src/lib/games.js',
        code: snippet(gamesSrc, 'export function searchGames'),
        role: '머리글의 "게임 찾기"에 친 글자로 추천 게임을 찾는다.',
        when: '검색 칸에 글자를 칠 때마다.',
        how: '한글 제목, 영어 제목, 줄임말(롤, 피온 등), 개발사에 검색어가 들어 있는 게임을 고르고, 이름이 검색어로 시작하는 게임을 앞에 둔다. 6개까지만 돌려준다.',
        result: '게임 배열. 검색 칸 아래 목록에 이름과 장르로 보여 준다.',
      },
      {
        name: 'SearchBox의 onKeyDown(e)',
        file: 'src/components/SearchBox.jsx',
        code: snippet(searchBoxSrc, 'const onKeyDown ='),
        role: '검색 목록을 키보드로 오간다.',
        when: '검색 칸에 초점이 있을 때 키를 누르면.',
        how: '아래·위 방향키로 고른 줄(active)을 옮기고 끝에서는 반대쪽 끝으로 넘어간다. Esc는 목록을 닫는다. 초점은 검색 칸에 그대로 두고 aria-activedescendant로 고른 줄을 알린다.',
        result: '고른 줄이 라임색 면으로 바뀐다. Enter를 누르면 onSubmit이 그 게임 페이지로 보낸다.',
      },
      {
        name: 'SearchBox의 onSubmit(e)',
        file: 'src/components/SearchBox.jsx',
        code: snippet(searchBoxSrc, 'const onSubmit ='),
        role: '검색 칸에서 Enter를 눌렀을 때 갈 곳을 정한다.',
        when: '검색 칸에서 Enter를 누르거나 휴대폰 자판의 검색 키를 누를 때.',
        how: '목록에서 고른 게임이 있으면 그 게임 상세로, 없으면 친 글자를 ?q=에 담아 게임 목록으로 간다. 빈 칸이면 아무 일도 하지 않는다.',
        result: '페이지가 바뀌면 검색 칸이 비워지고 목록이 닫힌다.',
      },
      {
        name: 'Shelf의 scrollByPage(direction)',
        file: 'src/components/Shelf.jsx',
        code: snippet(shelfSrc, 'const scrollByPage ='),
        role: '홈의 인기 게임처럼 옆으로 긴 줄을 ‹ › 버튼으로 넘긴다.',
        when: '줄 양쪽의 이전·다음 버튼을 누를 때. 휴대폰에서는 손가락으로 밀어 넘긴다.',
        how: '보이는 너비의 80%만큼 scrollBy로 옮긴다. 움직임은 CSS(scroll-behavior)가 맡고, 움직임 줄이기를 켠 사용자에게는 바로 옮긴다.',
        result: '다음 카드들이 보인다. 줄의 처음과 끝에서는 그쪽 버튼이 꺼진다(update).',
      },
      {
        name: 'useTheme()의 toggleTheme()',
        file: 'src/lib/useTheme.js',
        code: snippet(themeSrc, 'const toggleTheme ='),
        role: '밝은 테마와 어두운 테마를 바꾼다.',
        when: '머리글의 테마 버튼을 누를 때.',
        how: '지금 테마의 반대를 고르고 브라우저(localStorage)에 저장한다. html의 data-theme 값이 바뀌면 CSS 색 변수가 한꺼번에 바뀐다. 고른 적이 없으면 기기 설정(prefers-color-scheme)을 따른다.',
        result: '화면 색이 바뀌고 다음 방문에도 유지된다.',
      },
      {
        name: 'search(e)',
        file: 'src/pages/Store.jsx',
        code: snippet(storeSrc, 'const search ='),
        role: '상점 페이지의 할인 탭에서 게임 이름으로 검색한다.',
        when: '검색 칸에서 Enter를 누르거나 "검색" 버튼을 누를 때.',
        how: '폼의 기본 동작(새로고침)을 막고, 입력한 글자를 title에 넣고 첫 페이지로 돌아간다. 글자를 칠 때마다 요청하지 않도록 keyword와 title을 나눴다.',
        result: 'title이 바뀌면 useAsync가 /api/deals를 다시 불러 목록이 바뀐다.',
      },
      {
        name: 'Tabs의 onKeyDown(e)',
        file: 'src/components/Tabs.jsx',
        code: snippet(tabsSrc, 'const onKeyDown ='),
        role: '상점·소식 페이지가 함께 쓰는 탭을 키보드 좌우 방향키로 옮긴다.',
        when: '탭 버튼에 초점이 있을 때 키를 누르면.',
        how: '오른쪽이면 다음, 왼쪽이면 이전 탭을 고르고(끝에서는 반대쪽 끝으로) 그 탭에 초점을 옮긴다.',
        result: '선택한 탭의 목록이 보이고, 화면 낭독기는 aria-selected로 선택 상태를 읽는다.',
      },
      {
        name: 'Layout의 페이지 이동 처리',
        file: 'src/components/Layout.jsx',
        code: snippet(layoutSrc, 'useEffect(() => {\n    window.scrollTo'),
        role: '메뉴나 검색으로 페이지를 옮겼을 때 화면과 초점을 정리한다.',
        when: '주소의 경로(pathname)가 바뀔 때마다. 처음 열 때는 초점을 옮기지 않는다.',
        how: '맨 위로 스크롤하고, 본문(main)에 초점을 준다.',
        result: '키보드 사용자가 메뉴를 다시 지나가지 않고 바로 새 페이지 내용을 읽을 수 있다.',
      },
    ],
  },
  {
    group: '뉴스 분류 모델',
    items: [
      {
        name: 'features(title)',
        file: 'src/lib/naiveBayes.js',
        code: snippet(naiveBayesSrc, 'export function features'),
        role: '기사 제목을 모델이 셀 수 있는 조각(특징)으로 나눈다.',
        when: '학습할 때(scripts/train.mjs)와 화면에서 분류할 때(predict) 똑같이 쓴다.',
        how: '대괄호 머리말([지스타 26] 등)과 기호를 지우고 띄어쓰기로 낱말을 나눈다. 한국어는 "출시", "출시한다", "출시된다"처럼 끝이 바뀌므로 낱말 안의 두 글자 조각(출시, 시한…)도 함께 특징으로 쓴다.',
        result: "['w:신작', '신작', ...] 같은 특징 배열.",
      },
      {
        name: 'train(data)',
        file: 'scripts/train.mjs',
        code: snippet(trainSrc, 'function train'),
        role: '분류가 붙은 기사 제목으로 다항 나이브 베이즈 모델을 학습한다.',
        when: '개발자가 npm run train 을 실행할 때. 결과는 src/data/classifier.json 에 저장되어 사이트와 함께 배포된다.',
        how: '분류마다 특징이 몇 번 나왔는지 센다. 한 번도 안 나온 특징의 확률이 0이 되지 않도록 1을 더하고(라플라스 스무딩), 확률을 로그로 바꿔 저장한다. 두 번 이상 나온 특징만 남겨 파일을 줄인다.',
        result: '{ classes, prior, weights } 모델. 5겹 교차 검증 정확도도 함께 저장한다.',
      },
      {
        name: 'predict(title, m)',
        file: 'src/lib/naiveBayes.js',
        code: snippet(naiveBayesSrc, 'export function predict'),
        role: '학습한 모델로 기사 제목의 분류를 고른다.',
        when: '홈과 소식 페이지, 기사 상세 페이지가 뉴스 목록을 받은 뒤(withCategory).',
        how: '분류마다 사전 확률에서 시작해, 제목의 특징마다 그 분류에서의 로그 확률을 더한다. 점수가 가장 높은 분류를 고른다. 서버를 부르지 않고 브라우저에서 바로 계산한다.',
        result: "'R'(신작), 'U'(업데이트), 'S'(할인), 'E'(e스포츠), 'I'(업계), 'X'(기타) 중 하나. 기사 카드에 분류 표시로 붙고, 소식 페이지에서 분류별로 골라 볼 수 있다.",
      },
      {
        name: 'relatedGames(title)',
        file: 'src/lib/news.js',
        code: snippet(newsSrc, 'export function relatedGames'),
        role: '기사 제목에 나오는 추천 게임을 찾는다.',
        when: '기사 상세 페이지의 "관련 게임"을 그릴 때.',
        how: '게임마다 한국어 제목, 영어 제목, 줄임말(aliases)이 제목에 들어 있는지 본다. "명일방주: 엔드필드"처럼 다른 게임 이름을 품은 제목이 함께 걸리면 짧은 쪽을 뺀다.',
        result: '게임 배열. 누르면 그 게임의 상세 페이지로 간다.',
      },
      {
        name: 'parseNotice(body)',
        file: 'src/lib/notice.js',
        code: snippet(noticeSrc, 'export function parseNotice'),
        role: 'Steam 공지 본문을 문단·소제목·목록·그림·영상·상점 칸 블록으로 나눈다.',
        when: '공지 상세 페이지(NoticeDetail)를 그릴 때.',
        how: '\\[ 처럼 역슬래시가 붙은 대괄호는 글자라서 먼저 다른 문자로 바꿔 둔다. [previewyoutube]는 영상, [dynamiclink]의 상점 주소는 Steam 상점 칸, [img]는 그림 표시로 바꾸고, [p]·[br] 같은 줄바꿈 기호에서 나눈 뒤 남은 꾸밈 기호를 지운다. "[신규 캐릭터]"처럼 대괄호만 있는 줄은 소제목으로 쓴다.',
        result: "{ type: 'p' | 'h' | 'li' | 'img' | 'youtube' | 'steam' } 배열. 영상은 YouTube, 상점 칸은 Steam 위젯으로 공지 안의 같은 자리에 보여 준다.",
      },
      {
        name: 'useStoredState(key, initial)',
        file: 'src/lib/useStoredState.js',
        code: snippet(storedSrc, 'export function useStoredState'),
        role: '값을 브라우저(localStorage)에 저장해 다음 방문에도 유지한다.',
        when: '소식 페이지에서 "공지를 받을 게임"을 고를 때.',
        how: '처음에 저장된 값을 읽고, 값이 바뀔 때마다 JSON으로 저장한다. 사생활 보호 모드처럼 저장소를 못 쓰면 오류 없이 기본값으로 동작한다.',
        result: '[값, 값을 바꾸는 함수]. useState와 같은 모양으로 쓴다.',
      },
    ],
  },
];

const RESULT_CLASS = { [OK]: 'ok', [NO]: 'no', [NA]: 'na' };

function Checklist() {
  const all = CHECKLIST.flatMap((g) => g.items);
  const count = (res) => all.filter((item) => item[2] === res).length;

  return (
    <section className="section" aria-labelledby="doc-check">
      <h2 id="doc-check">1. 웹 접근성 체크리스트</h2>
      <p>
        한국형 웹 콘텐츠 접근성 지침(KWCAG) 2.2의 검사 항목 {all.length}개로 사이트 전체를 점검했습니다.
      </p>
      <ul className="summary">
        <li>
          <span className="res ok">{OK}</span> {count(OK)}개
        </li>
        <li>
          <span className="res no">{NO}</span> {count(NO)}개
        </li>
        <li>
          <span className="res na">{NA}</span> {count(NA)}개
        </li>
      </ul>
      <div className="table-wrap">
        <table className="check-table">
          <caption className="sr-only">KWCAG 2.2 검사 항목별 점검 결과</caption>
          <thead>
            <tr>
              <th scope="col">번호</th>
              <th scope="col">검사 항목</th>
              <th scope="col">결과</th>
              <th scope="col">근거</th>
            </tr>
          </thead>
          <tbody>
            {CHECKLIST.map((group) => [
              <tr key={group.principle} className="group">
                <th colSpan={4} scope="colgroup">
                  {group.principle}
                </th>
              </tr>,
              ...group.items.map(([num, name, res, why]) => (
                <tr key={num}>
                  <td className="num">{num}</td>
                  <th scope="row">{name}</th>
                  <td>
                    <span className={`res ${RESULT_CLASS[res]}`}>{res}</span>
                  </td>
                  <td>{why}</td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FunctionDocs() {
  return (
    <section className="section" aria-labelledby="doc-fn">
      <h2 id="doc-fn">3. 기능별 함수 설명</h2>
      {FUNCTIONS.map((group) => (
        <div key={group.group} className="fn-group">
          <h3>{group.group}</h3>
          {group.items.map((fn) => (
            <article key={fn.name} className="fn">
              <h4>
                <code>{fn.name}</code> <span className="fn-file">{fn.file}</span>
              </h4>
              <pre>
                <code>{fn.code}</code>
              </pre>
              <dl>
                <dt>역할</dt>
                <dd>{fn.role}</dd>
                <dt>호출 시점</dt>
                <dd>{fn.when}</dd>
                <dt>처리</dt>
                <dd>{fn.how}</dd>
                <dt>결과</dt>
                <dd>{fn.result}</dd>
              </dl>
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}

function ModelDocs() {
  return (
    <section className="section" aria-labelledby="doc-model">
      <h2 id="doc-model">4. 뉴스 분류 모델</h2>
      <p>
        게임 뉴스를 신작·업데이트·할인 같은 분류로 나눠 골라 볼 수 있도록 작은 분류
        모델을 직접 학습시켰습니다. 큰 언어 모델 대신 나이브 베이즈를 고른 이유는 모델 파일이 작아 사이트와
        함께 배포할 수 있고, 서버나 유료 API 없이 브라우저에서 바로 계산되기 때문입니다.
      </p>
      <dl className="model-facts">
        <div>
          <dt>학습 데이터</dt>
          <dd>게임메카 기사 제목 {modelInfo.samples}개에 분류를 직접 붙였습니다(data/headlines.tsv).</dd>
        </div>
        <div>
          <dt>분류</dt>
          <dd>{Object.values(LABELS).join(', ')}</dd>
        </div>
        <div>
          <dt>정확도</dt>
          <dd>
            5겹 교차 검증 {Math.round(modelInfo.accuracy * 1000) / 10}% (가장 많은 분류 하나만 고를 때는 약
            31%)
          </dd>
        </div>
        <div>
          <dt>다시 학습</dt>
          <dd>
            제목을 더 모아 data/headlines.tsv에 넣고 <code>npm run train</code>을 실행합니다(마지막 학습{' '}
            {modelInfo.trainedAt}).
          </dd>
        </div>
      </dl>
      <p className="hint">
        업데이트와 신작, 업계와 기타처럼 경계가 애매한 분류에서 틀리는 일이 있습니다. 그래서 하루 한 번 Gemini가
        그날 기사를 분류하고(getDigest), 이 모델은 그 뒤에 새로 올라온 기사와 Gemini를 쓸 수 없을 때 분류를 맡습니다.
      </p>
      <h3>Gemini가 하는 일</h3>
      <ul>
        <li>홈 맨 위의 오늘의 이슈 3줄</li>
        <li>기사 분류와 기사 상세의 1~3줄 요약</li>
        <li>인기 게임 Steam 공지의 1~3줄 요약 (글이 300자보다 짧은 공지는 요약하지 않음)</li>
      </ul>
      <p>
        서버 함수(/api/digest)가 하루 한 번만 부르고, API 키는 서버 환경 변수에만 있어 브라우저로 보내지 않습니다. 키가
        없거나 호출이 실패하면 요약 없이 학습한 모델의 분류만 씁니다.
      </p>
    </section>
  );
}

export default function Docs() {
  usePageTitle('프로젝트 문서');
  return (
    <div className="docs">
      <div className="page-head">
        <h1>프로젝트 문서</h1>
        <p>GamePick의 웹 접근성 점검, 사용 흐름, 주요 함수, 직접 학습한 뉴스 분류 모델을 정리했습니다.</p>
      </div>
      <nav aria-label="문서 목차" className="toc">
        <ol>
          <li>
            <a href="#doc-check">웹 접근성 체크리스트</a>
          </li>
          <li>
            <a href="#doc-flow">사용자 흐름도</a>
          </li>
          <li>
            <a href="#doc-fn">기능별 함수 설명</a>
          </li>
          <li>
            <a href="#doc-model">뉴스 분류 모델</a>
          </li>
        </ol>
      </nav>

      <Checklist />

      <section className="section" aria-labelledby="doc-flow">
        <h2 id="doc-flow">2. 사용자 흐름도</h2>
        <h3>사이트 이용 흐름</h3>
        <p>사이트에 들어와서 페이지를 고르고, 외부 사이트로 나가거나 창을 닫을 때까지의 흐름입니다.</p>
        <UserFlow />
        <h3>데이터 불러오기 흐름</h3>
        <p>모든 페이지가 데이터를 불러올 때 같은 순서를 따릅니다.</p>
        <DataFlow />
        <ul className="legend">
          <li>
            <span className="lg lg-start" aria-hidden="true" /> 시작·끝
          </li>
          <li>
            <span className="lg lg-step" aria-hidden="true" /> 화면·동작
          </li>
          <li>
            <span className="lg lg-ask" aria-hidden="true" /> 분기
          </li>
          <li>
            <span className="lg lg-ext" aria-hidden="true" /> 외부 사이트(새 창)
          </li>
        </ul>
      </section>

      <FunctionDocs />
      <ModelDocs />
    </div>
  );
}
