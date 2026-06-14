import type { Project, StepId, StepState, Track } from '@/types/project';
import { GATES_BY_STEP } from '@/domain/gates';
import { STEP_ORDER } from '@/domain/steps';
import { genId } from '@/utils/id';

export interface CreateProjectInput {
  title: string;
  field?: string;
  targetVenue?: string;
  deadline: string;
  startDate: string;
  totalWeeks: number;
}

export function createEmptyProject(input: CreateProjectInput): Project {
  const now = new Date().toISOString();
  const steps = {} as Project['steps'];
  for (const id of STEP_ORDER) {
    const gates = GATES_BY_STEP[id].map(g => ({ ...g, checked: false }));
    const aiTrack: Track = { startWeek: 1, durationWeeks: 2, progress: 0, status: 'pending', gates: [] };
    const humanTrack: Track = { startWeek: 1, durationWeeks: 2, progress: 0, status: 'pending', gates };
    steps[id] = { aiTrack, humanTrack } as StepState;
  }
  return {
    schemaVersion: '1.0',
    id: genId('proj'),
    title: input.title,
    field: input.field ?? '',
    targetVenue: input.targetVenue ?? '',
    deadline: input.deadline,
    createdAt: now,
    updatedAt: now,
    steps,
    activeStep: 'topic',
    ganttConfig: { totalWeeks: input.totalWeeks, startDate: input.startDate },
  };
}
