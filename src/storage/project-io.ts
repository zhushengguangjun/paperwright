import type { FileSystemPort, ProjectHandle } from '@/storage/interface';
import type { Project, StepId } from '@/types/project';
import { STEP_ORDER } from '@/domain/steps';

export const STEP_DIRS: Record<StepId, string> = {
  topic: '01-topic', literature: '02-literature', skeleton: '03-skeleton',
  draft: '04-draft', review: '05-review', final: '06-final',
};

const STEP_DATA_FILE: Record<StepId, string> = {
  topic: 'question-tree.json', literature: 'refs.json', skeleton: 'outline.json',
  draft: 'paragraphs.json', review: 'issues.json', final: 'checklist.json',
};

export async function initProjectFolders(adapter: FileSystemPort, handle: ProjectHandle, project: Project): Promise<void> {
  for (const id of STEP_ORDER) {
    await adapter.ensureDir(handle, `${STEP_DIRS[id]}/ai-products`);
  }
  await adapter.ensureDir(handle, '.versions');
  await writeProject(adapter, handle, project);
}

export async function writeProject(adapter: FileSystemPort, handle: ProjectHandle, project: Project): Promise<void> {
  const next = { ...project, updatedAt: new Date().toISOString() };
  await adapter.writeFile(handle, 'project.json', JSON.stringify(next, null, 2));
}

export async function readProject(adapter: FileSystemPort, handle: ProjectHandle): Promise<Project> {
  return JSON.parse(await adapter.readFile(handle, 'project.json'));
}

export async function writeStepData(adapter: FileSystemPort, handle: ProjectHandle, stepId: StepId, data: unknown): Promise<void> {
  await adapter.writeFile(handle, `${STEP_DIRS[stepId]}/${STEP_DATA_FILE[stepId]}`, JSON.stringify(data, null, 2));
}

export async function readStepData(adapter: FileSystemPort, handle: ProjectHandle, stepId: StepId): Promise<unknown> {
  const path = `${STEP_DIRS[stepId]}/${STEP_DATA_FILE[stepId]}`;
  if (!(await adapter.exists(handle, path))) return {};
  try { return JSON.parse(await adapter.readFile(handle, path)); } catch { return {}; }
}
