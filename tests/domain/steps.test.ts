import { describe, it, expect } from 'vitest';
import { STEPS, STEP_ORDER, getStep } from '@/domain/steps';

describe('steps config', () => {
  it('defines exactly 6 steps in order', () => {
    expect(STEP_ORDER).toEqual(['topic', 'literature', 'skeleton', 'draft', 'review', 'final']);
  });

  it('each step has id, label, aiRole, humanRole', () => {
    for (const id of STEP_ORDER) {
      const s = getStep(id);
      expect(s.id).toBe(id);
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.aiRole.length).toBeGreaterThan(0);
      expect(s.humanRole.length).toBeGreaterThan(0);
    }
  });

  it('topic step is first, final is last', () => {
    expect(STEPS[0].id).toBe('topic');
    expect(STEPS[5].id).toBe('final');
  });
});
