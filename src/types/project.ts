export type StepId = 'topic' | 'literature' | 'skeleton' | 'draft' | 'review' | 'final';

export type TrackKind = 'ai' | 'human';

export type StepStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export interface Gate {
  id: string;
  label: string;
  checked: boolean;
}

export interface Track {
  startWeek: number;       // 1-based
  durationWeeks: number;
  progress: number;        // 0..100
  status: StepStatus;
  gates: Gate[];           // empty for AI track; empty for draft human track
}

export interface StepState {
  aiTrack: Track;
  humanTrack: Track;
}

export interface GanttConfig {
  totalWeeks: number;
  startDate: string;       // ISO date
}

export interface Project {
  schemaVersion: string;
  id: string;
  title: string;
  field: string;
  targetVenue: string;
  deadline: string;        // ISO date
  createdAt: string;
  updatedAt: string;
  steps: Record<StepId, StepState>;
  activeStep: StepId;
  ganttConfig: GanttConfig;
}

export interface ProjectMeta {
  id: string;
  title: string;
  deadline: string;
  updatedAt: string;
  dirName: string;
}
