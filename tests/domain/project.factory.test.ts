import { describe, it, expect } from 'vitest';
import { createEmptyProject } from '@/domain/project.factory';
import { GATES_BY_STEP } from '@/domain/gates';

describe('createEmptyProject', () => {
  it('returns a Project with all 6 steps', () => {
    const p = createEmptyProject({
      title: 'My Paper',
      deadline: '2026-09-01',
      startDate: '2026-06-15',
      totalWeeks: 12,
    });
    const ids = Object.keys(p.steps);
    expect(ids).toEqual(['topic', 'literature', 'skeleton', 'draft', 'review', 'final']);
  });

  it('seeds each step human track with its gates (unchecked)', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.steps.topic.humanTrack.gates.map(g => g.id))
      .toEqual(GATES_BY_STEP.topic.map(g => g.id));
    expect(p.steps.topic.humanTrack.gates[0].checked).toBe(false);
  });

  it('draft step has empty gates array', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.steps.draft.humanTrack.gates).toEqual([]);
  });

  it('default track values: status pending, progress 0, startWeek 1', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    const t = p.steps.topic.aiTrack;
    expect(t.status).toBe('pending');
    expect(t.progress).toBe(0);
    expect(t.startWeek).toBe(1);
    expect(t.durationWeeks).toBeGreaterThan(0);
  });

  it('activeStep defaults to topic', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.activeStep).toBe('topic');
  });

  it('schemaVersion is 1.0', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.schemaVersion).toBe('1.0');
  });
});
