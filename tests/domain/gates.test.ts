import { describe, it, expect } from 'vitest';
import { GATES_BY_STEP, BLOCKS_NEXT_STEP, getGatesFor } from '@/domain/gates';

describe('gate config', () => {
  it('topic has direction_confirmed gate', () => {
    const g = getGatesFor('topic');
    expect(g.map(x => x.id)).toEqual(['direction_confirmed']);
  });

  it('literature has ref_verified gate', () => {
    expect(getGatesFor('literature').map(x => x.id)).toEqual(['ref_verified']);
  });

  it('skeleton has outline_reviewed gate', () => {
    expect(getGatesFor('skeleton').map(x => x.id)).toEqual(['outline_reviewed']);
  });

  it('draft has NO gates (tracked by word count)', () => {
    expect(getGatesFor('draft')).toEqual([]);
  });

  it('review has all_issues_closed gate', () => {
    expect(getGatesFor('review').map(x => x.id)).toEqual(['all_issues_closed']);
  });

  it('final has final_signoff gate', () => {
    expect(getGatesFor('final').map(x => x.id)).toEqual(['final_signoff']);
  });

  it('BLOCKS_NEXT_STEP: topic/literature/skeleton/review block next; draft/final do not', () => {
    expect(BLOCKS_NEXT_STEP.topic).toBe(true);
    expect(BLOCKS_NEXT_STEP.literature).toBe(true);
    expect(BLOCKS_NEXT_STEP.skeleton).toBe(true);
    expect(BLOCKS_NEXT_STEP.draft).toBe(false);
    expect(BLOCKS_NEXT_STEP.review).toBe(true);
    expect(BLOCKS_NEXT_STEP.final).toBe(false);
  });
});
