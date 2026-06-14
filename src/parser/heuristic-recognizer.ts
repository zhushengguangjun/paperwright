import type { RecognizeResult } from '@/types/import';
import { RULES } from '@/parser/rules';

export function recognize(text: string): RecognizeResult {
  const scored = RULES.map(rule => {
    const matchCounts = rule.patterns.map(p => (text.match(new RegExp(p.source, p.flags.includes('g') ? p.flags : p.flags + 'g')) || []).length);
    const totalMatches = matchCounts.reduce((a, b) => a + b, 0);
    const patternsHit = matchCounts.filter(c => c > 0).length;
    const minMatches = rule.minMatches ?? 1;
    const meetsThreshold = totalMatches >= minMatches;
    const confidence = meetsThreshold
      ? Math.min(1, rule.minConfidence * (1 + 0.1 * (totalMatches - minMatches)))
      : (minMatches === 1 && patternsHit > 0 ? rule.minConfidence * 0.5 : 0);
    return { rule, totalMatches, meetsThreshold, confidence };
  })
  .filter(s => s.confidence > 0)
  .sort((a, b) => b.confidence - a.confidence);

  if (scored.length === 0) {
    return {
      type: 'paragraph',
      confidence: 0.3,
      suggestedStep: 'draft',
      matchedRules: [],
    };
  }

  const best = scored[0];
  return {
    type: best.rule.type,
    confidence: Math.round(best.confidence * 100) / 100,
    suggestedStep: best.rule.suggestedStep,
    matchedRules: best.rule.patterns
      .map(p => p.source)
      .filter(src => new RegExp(src).test(text))
      .slice(0, 3),
  };
}
