import { create } from 'zustand';
import type { Project, StepId, Track, Gate } from '@/types/project';
import type { ProjectHandle, FileSystemPort, VersionSnapshot } from '@/storage/interface';
import { writeProject, readProject, initProjectFolders, writeStepData, readStepData } from '@/storage/project-io';
import { createEmptyProject } from '@/domain/project.factory';
import { createVersionSnapshot } from '@/domain/version.factory';
import { STEP_ORDER } from '@/domain/steps';
import { pickAdapter } from '@/storage';
import { areGatesSatisfied } from '@/domain/track-progress';

interface AppState {
  adapter: FileSystemPort;
  projects: { id: string; title: string; dirName: string; updatedAt: string }[];
  currentHandle: ProjectHandle | null;
  currentProject: Project | null;
  currentStep: StepId;
  loading: boolean;
  error: string | null;

  createProject: (input: { title: string; deadline: string; startDate: string; totalWeeks: number; field?: string; targetVenue?: string }) => Promise<void>;
  openProject: (handle: ProjectHandle) => Promise<void>;
  closeProject: () => void;
  navigateStep: (stepId: StepId) => void;
  updateTrack: (stepId: StepId, trackKind: 'aiTrack' | 'humanTrack', patch: Partial<Track>) => Promise<void>;
  toggleGate: (stepId: StepId, gateId: string) => Promise<void>;
  saveStepData: (stepId: StepId, data: unknown) => Promise<void>;
  saveVersion: (trigger: 'manual_save' | 'track_complete') => Promise<void>;
  listVersions: () => Promise<VersionSnapshot[]>;
  restoreVersion: (versionId: string) => Promise<void>;
  setError: (msg: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  adapter: pickAdapter(),
  projects: [],
  currentHandle: null,
  currentProject: null,
  currentStep: 'topic',
  loading: false,
  error: null,

  createProject: async (input) => {
    set({ loading: true, error: null });
    try {
      const project = createEmptyProject(input);
      const dirName = project.title.replace(/[^\w-]+/g, '-').slice(0, 40) || `proj-${project.id}`;
      const handle = await get().adapter.createProjectDir(dirName);
      await initProjectFolders(get().adapter, handle, project);
      set({
        currentHandle: handle,
        currentProject: project,
        currentStep: 'topic',
        loading: false,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      set({ loading: false, error: msg });
    }
  },

  openProject: async (handle) => {
    set({ loading: true, error: null });
    try {
      const project = await readProject(get().adapter, handle);
      set({
        currentHandle: handle,
        currentProject: project,
        currentStep: project.activeStep ?? 'topic',
        loading: false,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      set({ loading: false, error: msg });
    }
  },

  closeProject: () => set({ currentHandle: null, currentProject: null, currentStep: 'topic' }),

  navigateStep: (stepId) => {
    const p = get().currentProject;
    if (!p) return;
    set({ currentStep: stepId, currentProject: { ...p, activeStep: stepId } });
  },

  updateTrack: async (stepId, trackKind, patch) => {
    const { currentProject, currentHandle, adapter } = get();
    if (!currentProject || !currentHandle) return;
    const step = currentProject.steps[stepId];
    const nextTrack = { ...step[trackKind], ...patch };
    const nextStep = { ...step, [trackKind]: nextTrack };
    if (trackKind === 'humanTrack' && nextTrack.status === 'done' && !areGatesSatisfied(nextTrack)) {
      nextTrack.status = step.humanTrack.status;
    }
    const nextProject: Project = {
      ...currentProject,
      steps: { ...currentProject.steps, [stepId]: nextStep },
    };
    set({ currentProject: nextProject });
    await writeProject(adapter, currentHandle, nextProject);
  },

  toggleGate: async (stepId, gateId) => {
    const { currentProject, currentHandle, adapter } = get();
    if (!currentProject || !currentHandle) return;
    const step = currentProject.steps[stepId];
    const gates: Gate[] = step.humanTrack.gates.map(g =>
      g.id === gateId ? { ...g, checked: !g.checked } : g,
    );
    const nextTrack = { ...step.humanTrack, gates };
    const nextProject: Project = {
      ...currentProject,
      steps: { ...currentProject.steps, [stepId]: { ...step, humanTrack: nextTrack } },
    };
    set({ currentProject: nextProject });
    await writeProject(adapter, currentHandle, nextProject);
  },

  saveStepData: async (stepId, data) => {
    const { currentHandle, adapter } = get();
    if (!currentHandle) return;
    await writeStepData(adapter, currentHandle, stepId, data);
  },

  saveVersion: async (trigger) => {
    const { currentProject, currentHandle, adapter } = get();
    if (!currentProject || !currentHandle) return;
    const stepData: Record<string, unknown> = {};
    for (const id of STEP_ORDER) {
      stepData[id] = await readStepData(adapter, currentHandle, id);
    }
    const existing = await adapter.listVersions(currentHandle);
    const snap = createVersionSnapshot(currentProject, stepData, existing, trigger);
    await adapter.saveVersion(currentHandle, snap);
  },

  listVersions: async () => {
    const { currentHandle, adapter } = get();
    if (!currentHandle) return [];
    return adapter.listVersions(currentHandle);
  },

  restoreVersion: async (versionId) => {
    const { currentHandle, adapter } = get();
    if (!currentHandle) return;
    const list = await adapter.listVersions(currentHandle);
    const snap = list.find(v => v.versionId === versionId);
    if (!snap) return;
    await writeProject(adapter, currentHandle, snap.project as Project);
    for (const id of STEP_ORDER) {
      const data = (snap.stepData as Record<string, unknown>)[id];
      if (data && typeof data === 'object' && Object.keys(data as object).length > 0) {
        await writeStepData(adapter, currentHandle, id, data);
      }
    }
    set({ currentProject: snap.project as Project });
  },

  setError: (msg) => set({ error: msg }),
}));
