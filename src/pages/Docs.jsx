import upstreamSrc from '../../api/_lib/upstream.js?raw';
import steamSrc from '../../api/steam.js?raw';
import cardsSrc from '../components/Cards.jsx?raw';
import layoutSrc from '../components/Layout.jsx?raw';
import apiSrc from '../lib/api.js?raw';
import formatSrc from '../lib/format.js?raw';
import gamesSrc from '../lib/games.js?raw';
import { snippet } from '../lib/snippet';
import useAsyncSrc from '../lib/useAsync.js?raw';
import { usePageTitle } from '../lib/usePageTitle';
import dealsSrc from './Deals.jsx?raw';
import { CHECKLIST, NA, NO, OK } from './docs/checklist';
import { DataFlow, UserFlow } from './docs/Flowchart';
import gamesPageSrc from './Games.jsx?raw';
import homeSrc from './Home.jsx?raw';
import releasesSrc from './Releases.jsx?raw';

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
        result: '받은 JSON과 응답 헤더를 돌려준다. 할인 API의 전체 페이지 수가 헤더에 있어서 헤더도 함께 넘긴다.',
      },
      {
        name: 'getFeatured()',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getFeatured'),
        role: 'Steam 한국 상점의 특별 할인, 신작, 최고 판매, 출시 예정 목록을 받는다.',
        when: '홈과 신작·인기 페이지가 /api/steam?type=featured를 요청할 때.',
        how: 'cc=kr(원화), l=koreana(한국어)로 featuredcategories를 부르고, 필요한 네 목록만 골라 이름을 바꾼다. 목록이 없으면 빈 배열로 채운다.',
        result: '{ specials, newReleases, topSellers, comingSoon } 객체.',
      },
      {
        name: 'getNews(appids, count)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getNews'),
        role: '추천 게임들이 Steam에 올린 공식 공지를 한 번에 모아 최신순으로 정리한다.',
        when: '소식 페이지의 "추천 게임 공지" 탭과 게임 상세 페이지가 공지를 요청할 때.',
        how: '게임마다 Steam 이벤트 목록을 동시에 부른다(Promise.allSettled). lang_list=4_0으로 한국어 공지가 있으면 한국어를, 없으면 영어를 받는다. 한 게임이 실패해도 나머지 공지는 살린다.',
        result: '날짜가 최신인 것부터 정렬한 공지 배열. 영어 공지에는 korean: false가 붙어 화면에 "영문" 표시가 나온다.',
      },
      {
        name: 'getGameNews(count)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getGameNews'),
        role: '국내 게임 뉴스 사이트(게임메카)의 RSS를 읽어 기사 목록으로 바꾼다.',
        when: '홈의 "게임 뉴스"와 소식 페이지의 "게임 뉴스" 탭이 /api/news를 요청할 때.',
        how: 'RSS(XML) 글에서 정규식으로 item마다 제목, 링크, 썸네일, 날짜를 꺼낸다. 본문은 태그와 사진 설명(▲ …)을 지우고 160자까지만 남긴다.',
        result: '{ title, url, image, summary, source, date } 배열.',
      },
      {
        name: 'GET(request)',
        file: 'api/steam.js',
        code: snippet(steamSrc, 'export async function GET'),
        role: 'Vercel 서버 함수의 입구. 브라우저 요청을 받아 알맞은 함수로 넘긴다.',
        when: '브라우저가 /api/steam?type=... 주소를 부를 때.',
        how: 'type 값에 따라 getFeatured·getPrices·getApp·getNews 중 하나를 고른다. 성공하면 Vercel이 10분~1시간 동안 결과를 저장하도록 Cache-Control을 붙이고, 실패하면 502를 돌려준다.',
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
        when: 'fetchFeatured, fetchPrices, fetchNews가 부를 때.',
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
        role: '추천 게임 목록을 검색어·플랫폼·장르로 거르고 정렬한다.',
        when: '게임 페이지에서 검색 칸에 글자를 치거나 필터·정렬을 바꿀 때마다.',
        how: '한글 제목, 영어 제목, 개발사를 합친 글에 검색어가 들어 있는지 본다. 정렬은 출시 연월 글자 비교나 한국어 이름순(localeCompare)으로 한다.',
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
        when: '소식 카드(NewsCard)를 그릴 때.',
        how: '정규식으로 이미지 자리표시자({STEAM_CLAN_IMAGE}), [b] 같은 BBCode, HTML 태그, 주소를 지우고 &amp; 같은 문자를 되돌린 뒤 공백을 하나로 줄인다.',
        result: '두 줄까지만 보이는 요약 글.',
      },
      {
        name: 'Price({ price, isFree })',
        file: 'src/components/Cards.jsx',
        code: snippet(cardsSrc, 'export function Price'),
        role: '정가, 할인율, 할인가를 한 묶음으로 그리는 컴포넌트.',
        when: '게임 카드, Steam 카드, 게임 상세의 가격 칸.',
        how: 'Steam의 두 가지 가격 형식(initial/final, original_price/final_price)을 모두 받는다. 할인 중일 때만 "-50%"와 지운 정가를 함께 보여 준다.',
        result: '가격 표시 span. 지운 정가는 화면 낭독기에 "정가 …원"으로 읽힌다.',
      },
    ],
  },
  {
    group: '사용자 조작',
    items: [
      {
        name: 'Hero의 자동 넘김',
        file: 'src/pages/Home.jsx',
        code: snippet(homeSrc, 'useEffect(() => {\n    if (paused'),
        role: '홈 배너의 주목할 게임을 6초마다 다음 게임으로 넘긴다.',
        when: '홈이 열려 있는 동안. paused나 hovered 값이 바뀔 때 다시 설정된다.',
        how: '멈춤 버튼을 눌렀거나 마우스가 배너 위에 있으면 타이머를 만들지 않는다. 값이 바뀌면 이전 타이머를 지운다(clearInterval).',
        result: 'index가 바뀌어 배너의 게임 이름·설명·색이 바뀐다.',
      },
      {
        name: 'search(e)',
        file: 'src/pages/Deals.jsx',
        code: snippet(dealsSrc, 'const search ='),
        role: '할인 페이지에서 게임 이름으로 검색한다.',
        when: '검색 칸에서 Enter를 누르거나 "검색" 버튼을 누를 때.',
        how: '폼의 기본 동작(새로고침)을 막고, 입력한 글자를 title에 넣고 첫 페이지로 돌아간다. 글자를 칠 때마다 요청하지 않도록 keyword와 title을 나눴다.',
        result: 'title이 바뀌면 useAsync가 /api/deals를 다시 불러 목록이 바뀐다.',
      },
      {
        name: 'onKeyDown(e)',
        file: 'src/pages/Releases.jsx',
        code: snippet(releasesSrc, 'const onKeyDown ='),
        role: '신작·인기 탭을 키보드 좌우 방향키로 옮긴다.',
        when: '탭 버튼에 초점이 있을 때 키를 누르면.',
        how: '오른쪽이면 다음, 왼쪽이면 이전 탭을 고르고(끝에서는 반대쪽 끝으로) 그 탭에 초점을 옮긴다.',
        result: '선택한 탭의 목록이 보이고, 화면 낭독기는 aria-selected로 선택 상태를 읽는다.',
      },
      {
        name: 'Layout의 페이지 이동 처리',
        file: 'src/components/Layout.jsx',
        code: snippet(layoutSrc, 'useEffect(() => {\n    window.scrollTo'),
        role: '메뉴로 페이지를 옮겼을 때 화면과 초점을 정리한다.',
        when: '주소의 경로(pathname)가 바뀔 때마다. 처음 열 때는 초점을 옮기지 않는다.',
        how: '맨 위로 스크롤하고, 본문(main)에 초점을 준다.',
        result: '키보드 사용자가 메뉴를 다시 지나가지 않고 바로 새 페이지 내용을 읽을 수 있다.',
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

export default function Docs() {
  usePageTitle('프로젝트 문서');
  return (
    <div className="docs">
      <div className="page-head">
        <h1>프로젝트 문서</h1>
        <p>GamePick의 웹 접근성 점검, 사용 흐름, 주요 함수를 정리했습니다.</p>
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
    </div>
  );
}
