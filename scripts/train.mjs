// 뉴스 제목 분류기 학습 (다항 나이브 베이즈)
// 사용법: npm run train
// data/headlines.tsv 의 "분류<Tab>제목" 줄을 읽어 src/data/classifier.json 을 만든다.
import { readFile, writeFile } from 'node:fs/promises';
import { features, predict } from '../src/lib/naiveBayes.js';

const MIN_COUNT = 2; // 전체에서 두 번 이상 나온 특징만 남겨 파일을 작게 한다

const raw = await readFile(new URL('../data/headlines.tsv', import.meta.url), 'utf8');
const rows = raw
  .split('\n')
  .map((line) => line.split('\t'))
  .filter(([label, title]) => label && title)
  .map(([label, title]) => ({ label: label.trim(), title: title.trim() }));

function train(data) {
  const classes = [...new Set(data.map((r) => r.label))].sort();
  const docCount = classes.map(() => 0);
  const featCount = new Map(); // 특징 → 분류별 횟수
  const total = new Map();
  for (const { label, title } of data) {
    const c = classes.indexOf(label);
    docCount[c]++;
    for (const f of features(title)) {
      if (!featCount.has(f)) featCount.set(f, classes.map(() => 0));
      featCount.get(f)[c]++;
      total.set(f, (total.get(f) ?? 0) + 1);
    }
  }
  const kept = [...featCount.keys()].filter((f) => total.get(f) >= MIN_COUNT);
  const vocab = kept.length;
  const classTotal = classes.map((_, c) => kept.reduce((sum, f) => sum + featCount.get(f)[c], 0));
  const weights = {};
  for (const f of kept) {
    // 라플라스 스무딩: 한 번도 안 나온 특징도 확률이 0이 되지 않게 1을 더한다
    weights[f] = classes.map((_, c) =>
      Number(Math.log((featCount.get(f)[c] + 1) / (classTotal[c] + vocab)).toFixed(2)),
    );
  }
  const prior = docCount.map((n) => Number(Math.log(n / data.length).toFixed(3)));
  return { classes, prior, weights };
}

// 5겹 교차 검증: 데이터를 다섯 묶음으로 나눠, 한 묶음을 빼고 학습한 모델로 그 묶음을 맞혀 본다
function crossValidate(data, folds = 5) {
  let correct = 0;
  for (let k = 0; k < folds; k++) {
    const test = data.filter((_, i) => i % folds === k);
    const m = train(data.filter((_, i) => i % folds !== k));
    correct += test.filter((r) => predict(r.title, m) === r.label).length;
  }
  return correct / data.length;
}

const accuracy = crossValidate(rows);
const model = train(rows);
const baseline = Math.max(...model.classes.map((c) => rows.filter((r) => r.label === c).length)) / rows.length;

await writeFile(
  new URL('../src/data/classifier.json', import.meta.url),
  `${JSON.stringify({
    trainedAt: new Date().toISOString().slice(0, 10),
    samples: rows.length,
    accuracy: Number(accuracy.toFixed(3)),
    ...model,
  })}\n`,
);
console.log(`학습 ${rows.length}개, 특징 ${Object.keys(model.weights).length}개`);
console.log(`교차 검증 정확도 ${(accuracy * 100).toFixed(1)}% (가장 많은 분류만 찍으면 ${(baseline * 100).toFixed(1)}%)`);
