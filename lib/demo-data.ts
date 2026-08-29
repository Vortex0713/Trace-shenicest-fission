import { Dataset } from './types';

// 默认工作区保持为空。所有节点都由用户输入、人工确认或结构化抽取产生。
export const demoData: Dataset = {
  cases: [],
  sources: [],
  evidences: [],
  claims: [],
  conclusions: [],
  relationships: [],
  updates: [],
  audits: [],
};
