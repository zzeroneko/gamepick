import digestSrc from '../../api/_lib/digest.js?raw';
import upstreamSrc from '../../api/_lib/upstream.js?raw';
import tabsSrc from '../components/Tabs.jsx?raw';
import apiSrc from '../lib/api.js?raw';
import { LABELS, modelInfo } from '../lib/classify';
import gamesSrc from '../lib/games.js?raw';
import naiveBayesSrc from '../lib/naiveBayes.js?raw';
import noticeSrc from '../lib/notice.js?raw';
import { snippet } from '../lib/snippet';
import { usePageTitle } from '../lib/usePageTitle';
import themeSrc from '../lib/useTheme.js?raw';
import { CHECKLIST, NA, NO, OK } from './docs/checklist';
import { DataFlow, UserFlow } from './docs/Flowchart';
import '../styles/docs.css';

// 기능별 대표 함수 설명. 코드는 실제 소스 파일에서 잘라 온다.
const FUNCTIONS = [
  {
    group: '외부 데이터 받기 (서버)',
    items: [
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
        name: 'getGameNews(count, withBody)',
        file: 'api/_lib/upstream.js',
        code: snippet(upstreamSrc, 'export async function getGameNews'),
        role: '국내 게임 뉴스 사이트(게임메카)의 RSS를 읽어 기사 목록으로 바꾼다.',
        when: '홈의 "게임 뉴스"와 소식 페이지의 "게임 뉴스" 탭이 /api/news를 요청할 때.',
        how: 'RSS(XML) 글에서 정규식으로 item마다 제목, 링크, 썸네일, 날짜를 꺼낸다. 제목의 &amp;#039; 같은 문자는 decodeEntities로 푼다. 본문은 태그와 사진 설명(▲ …)을 지운 뒤 문장 끝에서 잘라 카드용 요약(160자)과 상세 페이지용 요약(320자)을 만든다. Gemini 요약에 쓸 때(withBody)만 본문 앞 1200자를 더 담는다. 기사 전문은 옮기지 않고 상세 페이지에서 게임메카 기사 페이지를 그대로 띄운다.',
        result: '{ id, title, url, image, summary, lead, source, date } 배열. id는 기사 번호라 /news/기사번호 주소로 상세 페이지를 연다.',
      },
      {
        name: 'getDigest()',
        file: 'api/_lib/digest.js',
        code: snippet(digestSrc, 'export async function getDigest'),
        role: 'Gemini에게 오늘의 게임 뉴스와 추천 게임 공지를 읽혀 이슈 3줄, 기사 분류·요약, 공지 요약을 받는다.',
        when: '/api/digest 가 불릴 때. 같은 날에는 처음 만든 결과를 다시 쓰고, 응답도 CDN이 하루(s-maxage=86400) 저장하므로 Gemini는 하루 1번 정도만 불린다.',
        how: '실제로 만드는 일은 makeDigest가 한다. 뉴스 20개(본문 앞 1200자)와 홈 인기 게임의 최근 Steam 공지 4개씩을 받아 한 번의 요청(프롬프트)으로 묶는다. JSON으로만 답하게 하고, 받은 결과에서 실제로 있는 기사·공지 id와 정해진 분류 기호만 남긴다(sanitize). 글자가 300자보다 적은 공지(대부분 이미지인 공지 포함)는 요약할 필요가 없어 보내지 않는다. API 키(GEMINI_API_KEY)는 Vercel 환경 변수에만 둔다.',
        result: '{ date, issues, categories, summaries(기사 요약 1~3줄), notices(공지 요약 1~3줄) }. 키가 없거나 실패하면 503을 돌려주고, 화면은 요약 없이 학습한 모델의 분류만 쓴다.',
      },
    ],
  },
  {
    group: '데이터 불러오기와 목록',
    items: [
      {
        name: 'withFallback(path, key)',
        file: 'src/lib/api.js',
        code: snippet(apiSrc, 'async function withFallback'),
        role: '실시간 데이터를 받다가 실패하면 미리 저장해 둔 데이터로 바꿔 준다.',
        when: 'fetchFeatured, fetchPrices, fetchGameNews, fetchNews가 부를 때.',
        how: 'request로 요청하고, 오류가 나면 src/data/fallback에 저장된 데이터가 있는지 본다.',
        result: '{ data, offline } 객체. 저장 데이터를 쓰면 offline이 true이고 저장한 시각(savedAt)이 함께 온다. 둘 다 없으면 오류를 그대로 던진다.',
      },
      {
        name: 'filterGames(list, filters)',
        file: 'src/lib/games.js',
        code: snippet(gamesSrc, 'export function filterGames'),
        role: '추천 게임 목록을 검색어·플랫폼·장르·출시 여부로 거르고 정렬한다.',
        when: '게임 페이지에서 검색 칸에 글자를 치거나 필터·정렬을 바꿀 때마다.',
        how: '한글 제목, 영어 제목, 줄임말(aliases), 개발사를 합친 글(searchText)에 검색어가 들어 있는지 본다. 출시 예정 게임(upcoming)은 출시 여부 필터로 따로 고를 수 있다. 정렬은 출시 연월(releaseKey, 연도만 있으면 그해 맨 뒤) 글자 비교나 한국어 이름순(localeCompare)으로 한다.',
        result: '조건에 맞는 게임 배열. 개수는 "n개 게임"으로 함께 보여 준다.',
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
        name: 'useTheme()의 toggleTheme()',
        file: 'src/lib/useTheme.js',
        code: snippet(themeSrc, 'const toggleTheme ='),
        role: '밝은 테마와 어두운 테마를 바꾼다.',
        when: '머리글의 테마 버튼을 누를 때.',
        how: '지금 테마의 반대를 고르고 브라우저(localStorage)에 저장한다. html의 data-theme 값이 바뀌면 CSS 색 변수가 한꺼번에 바뀐다. 고른 적이 없으면 기기 설정(prefers-color-scheme)을 따른다.',
        result: '화면 색이 바뀌고 다음 방문에도 유지된다.',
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
    ],
  },
  {
    group: '뉴스와 공지',
    items: [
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
        name: 'parseNotice(body)',
        file: 'src/lib/notice.js',
        code: snippet(noticeSrc, 'export function parseNotice'),
        role: 'Steam 공지 본문을 문단·소제목·목록·그림·영상·상점 칸 블록으로 나눈다.',
        when: '공지 상세 페이지(NoticeDetail)를 그릴 때.',
        how: '\\[ 처럼 역슬래시가 붙은 대괄호는 글자라서 먼저 다른 문자로 바꿔 둔다. [previewyoutube]는 영상, [dynamiclink]의 상점 주소는 Steam 상점 칸, [img]는 그림 표시로 바꾸고, [p]·[br] 같은 줄바꿈 기호에서 나눈 뒤 남은 꾸밈 기호를 지운다. "[신규 캐릭터]"처럼 대괄호만 있는 줄은 소제목으로 쓴다.',
        result: "{ type: 'p' | 'h' | 'li' | 'img' | 'youtube' | 'steam' } 배열. 영상은 YouTube, 상점 칸은 Steam 위젯으로 공지 안의 같은 자리에 보여 준다.",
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
              <pre tabIndex={0}>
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
        <li>홈 맨 위의 오늘의 이슈 3줄. 신작 출시, 대형 업데이트, e스포츠 대회를 먼저 고르고 회사 실적 같은 기사는 뺀다</li>
        <li>기사 분류와 기사 상세의 1~3줄 요약</li>
        <li>인기 게임 Steam 공지의 1~3줄 요약 (글이 300자보다 짧은 공지는 요약하지 않음)</li>
      </ul>
      <p>
        서버 함수(/api/digest)가 하루 한 번만 부르고, API 키는 서버 환경 변수에만 있어 브라우저로 보내지 않습니다. 키가
        없거나 호출이 실패하면 저장해 둔 요약을 만든 날짜와 함께 보여 주고, 그 뒤에 올라온 기사는 학습한 모델이 분류합니다.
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
