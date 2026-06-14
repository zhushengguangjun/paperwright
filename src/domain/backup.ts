import type { FileSystemPort, ProjectHandle, VersionSnapshot } from '@/storage/interface';
import type { Project } from '@/types/project';
import { readProject, readStepData, writeProject, writeStepData, initProjectFolders } from '@/storage/project-io';
import { STEP_ORDER } from '@/domain/steps';

export interface BackupBundle {
  schemaVersion: string;
  exportedAt: string;
  project: Project;
  stepData: Record<string, unknown>;
  versions: VersionSnapshot[];
}

export async function exportBackup(adapter: FileSystemPort, handle: ProjectHandle): Promise<BackupBundle> {
  const project = await readProject(adapter, handle);
  const stepData: Record<string, unknown> = {};
  for (const id of STEP_ORDER) stepData[id] = await readStepData(adapter, handle, id);
  const versions = await adapter.listVersions(handle);
  return { schemaVersion: '1.0', exportedAt: new Date().toISOString(), project, stepData, versions };
}

export async function importBackup(adapter: FileSystemPort, handle: ProjectHandle, bundle: BackupBundle): Promise<Project> {
  await initProjectFolders(adapter, handle, bundle.project);
  await writeProject(adapter, handle, bundle.project);
  for (const id of STEP_ORDER) {
    const data = bundle.stepData?.[id];
    if (data && typeof data === 'object' && Object.keys(data as object).length > 0) {
      await writeStepData(adapter, handle, id, data);
    }
  }
  for (const v of bundle.versions ?? []) await adapter.saveVersion(handle, v);
  return bundle.project;
}
