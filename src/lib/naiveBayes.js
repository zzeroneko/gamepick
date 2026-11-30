// 나이브 베이즈 분류에 쓰는 계산. 학습 스크립트(Node)와 화면(브라우저)이 함께 쓴다.

// 제목을 특징으로 바꾼다: 낱말 + 낱말 안의 붙어 있는 두 글자.
// 한국어는 조사가 붙어 낱말이 자주 바뀌므로 두 글자 조각이 더 잘 맞는다.
export function features(title) {
  const text = title
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const words = text.split(/\s+/).filter((w) => w.length > 1);
  const grams = [];
  for (const w of words) for (let i = 0; i < w.length - 1; i++) grams.push(w.slice(i, i + 2));
  return [...words.map((w) => `w:${w}`), ...grams];
}

// 분류마다 점수(로그 확률)를 더해 가장 높은 것을 고른다
export function predict(title, m) {
  if (!m?.classes) return null;
  const scores = [...m.prior];
  for (const f of features(title)) {
    const weights = m.weights[f];
    if (!weights) continue;
    for (let c = 0; c < scores.length; c++) scores[c] += weights[c];
  }
  let best = 0;
  for (let c = 1; c < scores.length; c++) if (scores[c] > scores[best]) best = c;
  return m.classes[best];
}
