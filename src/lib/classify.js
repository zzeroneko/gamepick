// scripts/train.mjs 로 학습한 모델을 쓴다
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

// 모델이 없으면 null
export const classify = (title) => predict(title, model);
