// 소스 파일 글에서 startText로 시작하는 함수(또는 문장) 하나를 잘라 낸다.
// 괄호 깊이를 세다가 바깥으로 돌아온 '}' 나 ';' 에서 끝낸다.
export function snippet(source, startText) {
  const found = source.indexOf(startText);
  if (found < 0) return '';
  const begin = source.lastIndexOf('\n', found) + 1;
  let depth = 0;
  for (let i = found; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{' || ch === '(') depth++;
    else if (ch === '}' || ch === ')') depth--;
    if (depth === 0 && (ch === '}' || ch === ';')) {
      const end = source[i + 1] === ';' ? i + 2 : i + 1;
      return dedent(source.slice(begin, end));
    }
  }
  return dedent(source.slice(begin));
}

function dedent(code) {
  const lines = code.split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(indent)).join('\n');
}
