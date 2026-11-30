// 뉴스 제목 분류기. scripts/train.mjs 로 학습한 나이브 베이즈 모델(src/data/classifier.json)을 쓴다.
import model from '../data/classifier.json';
import { predict } from './naiveBayes';

export const LABELS = {
  R: '신작',
  U: '업데이트',
  S: '할인',
  E: 'e스포츠',
  I: '업계',
  X: '기타',
};

export const modelInfo = { samples: model.samples, accuracy: model.accuracy, trainedAt: model.trainedAt };

// 모델이 없으면(학습 전) null 을 돌려주고, 화면은 분류 없이 보여 준다
export const classify = (title) => predict(title, model);
