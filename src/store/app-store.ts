import { create } from 'zustand';
import type { Project, StepId, Track, Gate } from '@/types/project';
import type { ProjectHandle, FileSystemPort, VersionSnapshot } from '@/storage/interface';
import { writeProject, readProject, initProjectFolders, writeStepData, readStepData } from '@/storage/project-io';
import { createEmptyProject } from '@/domain/project.factory';
import { createVersionSnapshot } from '@/domain/version.factory';
import { STEP_ORDER } from '@/domain/steps';
import { pickAdapter } from '@/storage';
import { areGatesSatisfied } from '@/domain/track-progress';

const HANDLE_DB = 'paperwright-meta';
const HANDLE_STORE = 'session';
const LS_LAST_DIR = 'pw_lastDirName';

function openMetaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(HANDLE_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(HANDLE_STORE)) {
        req.result.createObjectStore(HANDLE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function isStructuredCloneableHandle(raw: unknown): boolean {
  return !!raw && typeof (raw as any).queryPermission === 'function';
}

export async function persistHandle(handle: ProjectHandle): Promise<void> {
  if (!handle) return;
  const raw = handle.raw;
  if (!isStructuredCloneableHandle(raw)) return;
  try {
    const db = await openMetaDb();
    await new Promise<void>((res, rej) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      const r = tx.objectStore(HANDLE_STORE).put(raw, 'lastDirHandle');
      r.onsuccess = () => res();
      r.onerror = () => rej(r.error);
    });
    db.close();
    localStorage.setItem(LS_LAST_DIR, handle.dirName);
  } catch {
    /* ignore persistence errors */
  }
}

export async function loadLastHandle(): Promise<ProjectHandle | null> {
  if (typeof window === 'undefined') return null;
  let dirName: string | null = null;
  try {
    dirName = localStorage.getItem(LS_LAST_DIR);
  } catch {
    return null;
  }
  if (!dirName) return null;
  try {
    const db = await openMetaDb();
    const raw = await new Promise<unknown>((res, rej) => {
      const r = db.transaction(HANDLE_STORE).objectStore(HANDLE_STORE).get('lastDirHandle');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    db.close();
    if (!raw) return null;
    if (isStructuredCloneableHandle(raw)) {
      const perm = await (raw as any).queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        const req2 = await (raw as any).requestPermission({ mode: 'readwrite' });
        if (req2 !== 'granted') return null;
      }
    }
    return { dirName, raw };
  } catch {
    return null;
  }
}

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
      void persistHandle(handle);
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
      void persistHandle(handle);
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

let bootstrapped = false;
export async function bootstrap(): Promise<void> {
  if (bootstrapped) return;
  bootstrapped = true;
  try {
    const handle = await loadLastHandle();
    if (!handle) return;
    const project = await readProject(pickAdapter(), handle);
    useAppStore.setState({
      currentHandle: handle,
      currentProject: project,
      currentStep: project.activeStep ?? 'topic',
    });
  } catch {
    /* ignore bootstrap errors — user can still open a project manually */
  }
}

if (typeof window !== 'undefined') {
  void bootstrap();
}
