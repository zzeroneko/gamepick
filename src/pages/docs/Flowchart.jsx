// 사용자 흐름도 (SVG). 상자 종류: start(시작·끝), step(화면·동작), ext(새 창), ask(분기)
function Node({ x, y, w = 180, h = 44, kind = 'step', children }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g className={`fc-${kind}`}>
      {kind === 'ask' ? (
        <polygon points={`${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`} />
      ) : (
        <rect x={x} y={y} width={w} height={h} rx={kind === 'start' ? h / 2 : 8} />
      )}
      <text x={cx} y={cy} dominantBaseline="central" textAnchor="middle">
        {children}
      </text>
    </g>
  );
}

function Line({ d, arrow = true, label, lx, ly, marker = 'fc-arrow1' }) {
  return (
    <g className="fc-line">
      <path d={d} markerEnd={arrow ? `url(#${marker})` : undefined} />
      {label && (
        <text x={lx} y={ly} textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}

function Arrowhead({ id }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" />
      </marker>
    </defs>
  );
}

const COLS = [120, 360, 600, 840];
const ROWS = [290, 362, 434, 506];

const BRANCHES = [
  ['게임 찾기 (검색)', '목록에서 게임 고르기', '게임 상세 보기', ['공식 사이트·상점']],
  ['게임', '검색·장르·플랫폼 필터', '게임 상세 보기', ['공식 사이트·상점']],
  ['상점', '할인·신작·최고 판매 탭', '검색·정렬·다음 페이지', ['Steam 상점']],
  ['소식', '탭·분류 고르기', '기사·공지 상세', ['기사·공지 원문']],
];

export function UserFlow() {
  return (
    <svg
      className="flowchart"
      viewBox="0 0 960 680"
      role="img"
      aria-labelledby="flow1-title flow1-desc"
    >
      <title id="flow1-title">사용자 행동 흐름도</title>
      <desc id="flow1-desc">
        사이트에 들어오면 홈 화면을 보고, 머리글의 게임 찾기나 메뉴의 게임, 상점, 소식 중 하나를 고른다.
        각 페이지에서 검색이나 필터를 쓰고 항목을 누르면 상세 페이지나 외부 사이트(새 창)가 열린다. 다른 메뉴를
        더 볼지에 따라 메뉴 선택으로 돌아가거나 창을 닫고 끝낸다.
      </desc>
      <Arrowhead id="fc-arrow1" />

      <Node x={380} y={16} kind="start">
        사이트 접속
      </Node>
      <Line d="M480 60 V88" />
      <Node x={380} y={92}>
        홈 (이슈·인기·할인·뉴스)
      </Node>
      <Line d="M480 136 V164" />
      <Node x={380} y={168} w={200} h={70} kind="ask">
        검색·메뉴 선택
      </Node>

      <Line d="M480 238 V262" arrow={false} />
      <Line d="M120 262 H840" arrow={false} />
      {COLS.map((cx) => (
        <Line key={cx} d={`M${cx} 262 V286`} />
      ))}

      {BRANCHES.map((steps, col) =>
        steps.map((step, row) => {
          const external = Array.isArray(step);
          const y = ROWS[row];
          return (
            <g key={`${col}-${row}`}>
              <Node x={COLS[col] - 90} y={y} kind={external ? 'ext' : 'step'}>
                {external ? `${step[0]} (새 창)` : step}
              </Node>
              {row < steps.length - 1 && <Line d={`M${COLS[col]} ${y + 44} V${y + 68}`} />}
            </g>
          );
        }),
      )}

      {BRANCHES.map((steps, col) => (
        <Line key={`down-${col}`} d={`M${COLS[col]} ${ROWS[steps.length - 1] + 44} V576`} arrow={false} />
      ))}
      <Line d="M120 576 H840" arrow={false} />
      <Line d="M480 576 V596" />
      <Node x={370} y={600} w={220} h={64} kind="ask">
        다른 메뉴를 더 볼까?
      </Node>
      <Line d="M370 632 H16 V203 H376" label="예" lx={190} ly={622} />
      <Line d="M590 632 H676" label="아니오" lx={632} ly={622} />
      <Node x={680} y={610} w={150} kind="start">
        창 닫기 (끝)
      </Node>
    </svg>
  );
}

export function DataFlow() {
  return (
    <svg className="flowchart" viewBox="0 70 960 320" role="img" aria-labelledby="flow2-title flow2-desc">
      <title id="flow2-title">데이터 불러오기 흐름도</title>
      <desc id="flow2-desc">
        페이지가 열리면 서버 함수에 데이터를 요청한다. 응답이 오면 목록을 보여 준다. 실패하면 저장된
        데이터가 있는지 보고, 있으면 저장된 데이터와 안내 문구를, 없으면 오류 문구와 다시 시도 버튼을
        보여 준다. 다시 시도를 누르면 처음부터 다시 요청한다.
      </desc>
      <Arrowhead id="fc-arrow2" />

      <Node x={16} y={108} w={150} kind="start">
        페이지 열기
      </Node>
      <Line marker="fc-arrow2" d="M166 130 H206" />
      <Node x={210} y={108} w={200}>
        /api 함수에 요청
      </Node>
      <Line marker="fc-arrow2" d="M410 130 H446" />
      <Node x={450} y={95} w={160} h={70} kind="ask">
        응답 성공?
      </Node>
      <Line marker="fc-arrow2" d="M610 130 H696" label="예" lx={650} ly={120} />
      <Node x={700} y={108} w={240}>
        목록·가격·소식 표시
      </Node>

      <Line marker="fc-arrow2" d="M530 165 V206" label="아니오" lx={560} ly={190} />
      <Node x={440} y={210} w={180} h={70} kind="ask">
        저장된 데이터?
      </Node>
      <Line marker="fc-arrow2" d="M620 245 H696" label="예" lx={650} ly={235} />
      <Node x={700} y={223} w={240}>
        저장 데이터 + 안내 문구
      </Node>

      <Line marker="fc-arrow2" d="M530 280 V316" label="아니오" lx={560} ly={302} />
      <Node x={420} y={320} w={220}>
        오류 문구 + 다시 시도
      </Node>
      <Line marker="fc-arrow2" d="M420 342 H310 V156" label="다시 시도" lx={360} ly={334} />
    </svg>
  );
}
