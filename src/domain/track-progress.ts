import type { Project, StepId, StepState, Track } from '@/types/project';
import { BLOCKS_NEXT_STEP } from '@/domain/gates';
import { STEP_ORDER } from '@/domain/steps';

export function areGatesSatisfied(track: Track): boolean {
  return track.gates.every(g => g.checked);
}

export function isHumanTrackComplete(step: StepState): boolean {
  return step.humanTrack.status === 'done' && areGatesSatisfied(step.humanTrack);
}

export function isStepUnlocked(project: Project, stepId: StepId): boolean {
  const idx = STEP_ORDER.indexOf(stepId);
  if (idx <= 0) return true;
  for (let i = 0; i < idx; i++) {
    const prevId = STEP_ORDER[i];
    if (!BLOCKS_NEXT_STEP[prevId]) continue;
    if (!isHumanTrackComplete(project.steps[prevId])) return false;
  }
  return true;
}

export function computeStepProgress(step: StepState): number {
  return Math.round((step.aiTrack.progress + step.humanTrack.progress) / 2);
}

export function nextBlockedStep(project: Project, fromStepId: StepId): StepId | null {
  const startIdx = STEP_ORDER.indexOf(fromStepId) + 1;
  for (let i = startIdx; i < STEP_ORDER.length; i++) {
    const id = STEP_ORDER[i];
    if (!isStepUnlocked(project, id)) return id;
  }
  return null;
}
