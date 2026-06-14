import { describe, it, expect } from 'vitest';
import { recognize } from '@/parser/heuristic-recognizer';

describe('heuristic recognizer', () => {
  it('recognizes DOI text as ref with confidence >= 0.9', () => {
    const text = 'See Wang (2023). DOI:10.1109/SENSOR.2023.12345 for details.';
    const r = recognize(text);
    expect(r.type).toBe('ref');
    expect(r.confidence).toBeGreaterThanOrEqual(0.9);
    expect(r.suggestedStep).toBe('literature');
  });

  it('recognizes bibtex @article as ref', () => {
    const text = '@article{wang2023,\n  title={OBE Reform},\n  author={Wang, L.},\n  year={2023}\n}';
    const r = recognize(text);
    expect(r.type).toBe('ref');
    expect(r.suggestedStep).toBe('literature');
  });

  it('recognizes multi-level outline (3+ matches)', () => {
    const text = '1. 引言\n1.1 研究背景\n1.2 研究意义\n2. 文献综述\n2.1 国内研究';
    const r = recognize(text);
    expect(r.type).toBe('outline');
    expect(r.suggestedStep).toBe('skeleton');
  });

  it('does NOT classify as outline with fewer than 3 numbered lines', () => {
    const text = '1. only one\n2. second line';
    const r = recognize(text);
    expect(r.type).not.toBe('outline');
  });

  it('recognizes review issues (2+ matches)', () => {
    const text = '问题：方法论不足。建议：补充实验组。局限：样本量小。';
    const r = recognize(text);
    expect(r.type).toBe('review-issue');
    expect(r.suggestedStep).toBe('review');
  });

  it('recognizes long prose as paragraph', () => {
    const text = 'A'.repeat(250);
    const r = recognize(text);
    expect(r.type).toBe('paragraph');
    expect(r.suggestedStep).toBe('draft');
  });

  it('returns matchedRules array (non-empty when matched)', () => {
    const text = 'DOI:10.1109/xxx';
    const r = recognize(text);
    expect(r.matchedRules.length).toBeGreaterThan(0);
  });

  it('low-confidence (< min) result: still returns best guess but flagged', () => {
    const text = '随便一句话没有明显特征';
    const r = recognize(text);
    expect(r.confidence).toBeLessThan(0.7);
  });
});
