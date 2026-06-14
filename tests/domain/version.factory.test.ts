import { describe, it, expect } from 'vitest';
import { createVersionSnapshot, nextVersionId } from '@/domain/version.factory';
import { createEmptyProject } from '@/domain/project.factory';

const project = createEmptyProject({ title: 'T', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12 });

describe('version factory', () => {
  it('nextVersionId increments from existing list', () => {
    expect(nextVersionId([])).toBe('v001');
    expect(nextVersionId([{ versionId: 'v001' } as any])).toBe('v002');
    expect(nextVersionId([{ versionId: 'v005' } as any])).toBe('v006');
  });

  it('createVersionSnapshot includes project + stepData + ISO timestamp', () => {
    const snap = createVersionSnapshot(project, { topic: { foo: 1 } }, [], 'manual_save');
    expect(snap.project).toEqual(project);
    expect(snap.stepData.topic).toEqual({ foo: 1 });
    expect(snap.versionId).toBe('v001');
    expect(snap.trigger).toBe('manual_save');
    expect(new Date(snap.createdAt).toISOString()).toBe(snap.createdAt);
  });

  it('createVersionSnapshot with existing list uses next number', () => {
    const snap = createVersionSnapshot(project, {}, [{ versionId: 'v003' } as any], 'track_complete');
    expect(snap.versionId).toBe('v004');
  });
});
