import type { StepId } from '@/types/project';

export interface GateDef {
  id: string;
  label: string;
}

export const GATES_BY_STEP: Record<StepId, GateDef[]> = {
  topic:      [{ id: 'direction_confirmed', label: '研究方向已确认' }],
  literature: [{ id: 'ref_verified',         label: '所有引用至少核实一次' }],
  skeleton:   [{ id: 'outline_reviewed',     label: '论点 + 大纲已 review' }],
  draft:      [],
  review:     [{ id: 'all_issues_closed',    label: '所有审稿问题已决策' }],
  final:      [{ id: 'final_signoff',        label: '终审签发' }],
};

export const BLOCKS_NEXT_STEP: Record<StepId, boolean> = {
  topic: true,
  literature: true,
  skeleton: true,
  draft: false,
  review: true,
  final: false,
};

export function getGatesFor(stepId: StepId): GateDef[] {
  return GATES_BY_STEP[stepId];
}
