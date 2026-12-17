// 학습 스크립트와 화면이 같이 쓴다

// 낱말 + 두 글자 조각. 조사 때문에 두 글자 조각이 더 잘 맞는다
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
