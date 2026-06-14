import type { StepId } from '@/types/project';

export interface StepDef {
  id: StepId;
  index: number;            // 1..6
  label: string;
  aiRole: string;           // short tag shown on AI track bar
  humanRole: string;        // short tag shown on human track bar
}

export const STEPS: StepDef[] = [
  { id: 'topic',       index: 1, label: '选题',       aiRole: '苏格拉底追问',   humanRole: '定方向' },
  { id: 'literature',  index: 2, label: '文献调研',   aiRole: '检索+摘要',       humanRole: '核实引用' },
  { id: 'skeleton',    index: 3, label: '搭骨架',     aiRole: '范文矩阵',        humanRole: '定论点结构' },
  { id: 'draft',       index: 4, label: '写初稿',     aiRole: '逐段扩写',        humanRole: '口述+接受' },
  { id: 'review',      index: 5, label: '审稿',       aiRole: '魔鬼辩护人',      humanRole: '决策修改' },
  { id: 'final',       index: 6, label: '润色定稿',   aiRole: '润色+核查',       humanRole: '通读签发' },
];

export const STEP_ORDER: StepId[] = STEPS.map(s => s.id);

export function getStep(id: StepId): StepDef {
  const s = STEPS.find(x => x.id === id);
  if (!s) throw new Error(`Unknown step: ${id}`);
  return s;
}
