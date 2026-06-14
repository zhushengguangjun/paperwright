import { describe, it, expect } from 'vitest';
import { RULES } from '@/parser/rules';

describe('recognition rules table', () => {
  it('has a rule for ref with minConfidence 0.9', () => {
    const r = RULES.find(x => x.type === 'ref')!;
    expect(r.suggestedStep).toBe('literature');
    expect(r.minConfidence).toBeGreaterThanOrEqual(0.9);
    expect(r.patterns.length).toBeGreaterThan(0);
  });

  it('has a rule for outline with minMatches 3', () => {
    const r = RULES.find(x => x.type === 'outline')!;
    expect(r.suggestedStep).toBe('skeleton');
    expect(r.minMatches).toBe(3);
  });

  it('has a rule for review-issue with minMatches 2', () => {
    const r = RULES.find(x => x.type === 'review-issue')!;
    expect(r.suggestedStep).toBe('review');
    expect(r.minMatches).toBe(2);
  });

  it('has a rule for paragraph with suggestedStep draft', () => {
    const r = RULES.find(x => x.type === 'paragraph')!;
    expect(r.suggestedStep).toBe('draft');
  });

  it('has a rule for topic', () => {
    const r = RULES.find(x => x.type === 'topic')!;
    expect(r.suggestedStep).toBe('topic');
  });

  it('all patterns are valid RegExp', () => {
    for (const rule of RULES) {
      for (const p of rule.patterns) {
        expect(p).toBeInstanceOf(RegExp);
      }
    }
  });
});
