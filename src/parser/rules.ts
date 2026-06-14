import type { ContentType } from '@/types/import';
import type { StepId } from '@/types/project';

export interface RecognizeRule {
  type: ContentType;
  patterns: RegExp[];
  suggestedStep: StepId;
  minConfidence: number;     // baseline confidence when matched
  minMatches?: number;       // how many pattern hits required (default 1)
}

export const RULES: RecognizeRule[] = [
  {
    type: 'ref',
    patterns: [
      /DOI:\s*10\.\S{4,}/i,
      /@[a-z]+\{[^,]+,/i,
      /\b[A-Z][a-z]+,\s+[A-Z]\.\s*\(\d{4}\)\./,
    ],
    suggestedStep: 'literature',
    minConfidence: 0.9,
  },
  {
    type: 'summary',
    patterns: [
      /\babstract\b/i,
      /摘要/,
    ],
    suggestedStep: 'literature',
    minConfidence: 0.7,
    minMatches: 1,
  },
  {
    type: 'outline',
    patterns: [
      /^(?:\d+\.)+\d*\s+\S+/m,
      /^第[一二三四五六七八九十]+[章节]/m,
    ],
    suggestedStep: 'skeleton',
    minConfidence: 0.75,
    minMatches: 3,
  },
  {
    type: 'review-issue',
    patterns: [
      /(?:问题|不足|建议|局限|缺陷|weakness|limitation|issue|concern)/i,
    ],
    suggestedStep: 'review',
    minConfidence: 0.7,
    minMatches: 2,
  },
  {
    type: 'paragraph',
    patterns: [
      /[A-Za-z\u4e00-\u9fa5]{200,}/,  // long run of letters/CJK → continuous prose
    ],
    suggestedStep: 'draft',
    minConfidence: 0.6,
  },
  {
    type: 'topic',
    patterns: [
      /(?:研究方向|为什么|意义|hypothesis|研究问题)/i,
    ],
    suggestedStep: 'topic',
    minConfidence: 0.6,
    minMatches: 1,
  },
];
