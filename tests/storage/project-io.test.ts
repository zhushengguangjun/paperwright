import { describe, it, expect, beforeEach } from 'vitest';
import { writeProject, readProject, initProjectFolders, readStepData, writeStepData, STEP_DIRS } from '@/storage/project-io';
import { FallbackAdapter } from '@/storage/fallback-adapter';
import { createEmptyProject } from '@/domain/project.factory';
import type { ProjectHandle } from '@/storage/interface';

describe('project-io', () => {
  let adapter: FallbackAdapter;
  let handle: ProjectHandle;
  let project: ReturnType<typeof createEmptyProject>;

  beforeEach(async () => {
    adapter = new FallbackAdapter();
    handle = await adapter.createProjectDir('test');
    indexedDB.deleteDatabase('paperwright');
    handle = await adapter.createProjectDir('test');
    project = createEmptyProject({ title: 'T', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12 });
  });

  it('writeProject + readProject round-trips', async () => {
    await writeProject(adapter, handle, project);
    const read = await readProject(adapter, handle);
    expect(read.title).toBe('T');
    expect(read.steps.topic.humanTrack.gates[0].id).toBe('direction_confirmed');
  });

  it('initProjectFolders creates 6 step dirs + project.json', async () => {
    await initProjectFolders(adapter, handle, project);
    const names = (await adapter.listDir(handle, '')).map(e => e.name);
    expect(names).toContain('01-topic');
    expect(names).toContain('02-literature');
    expect(names).toContain('06-final');
    expect(names).toContain('project.json');
  });

  it('initProjectFolders creates ai-products subdir per step', async () => {
    await initProjectFolders(adapter, handle, project);
    const sub = (await adapter.listDir(handle, '01-topic')).map(e => e.name);
    expect(sub).toContain('ai-products');
  });

  it('readStepData returns {} when missing', async () => {
    expect(await readStepData(adapter, handle, 'topic')).toEqual({});
  });

  it('writeStepData + readStepData round-trip', async () => {
    await writeStepData(adapter, handle, 'topic', { type: 'question-tree', root: {} });
    const data: any = await readStepData(adapter, handle, 'topic');
    expect(data.type).toBe('question-tree');
  });
});
