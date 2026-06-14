import type { StepId } from './project';

export type ContentType =
  | 'ref'           // citation entry
  | 'summary'       // abstract / literature summary
  | 'outline'       // numbered outline
  | 'paragraph'     // draft paragraph
  | 'review-issue'  // reviewer comment
  | 'topic';        // research direction

export interface RefItem {
  index: number;
  raw: string;
  authors?: string[];
  year?: number;
  title?: string;
  doi?: string;
}

export interface ParsedContent {
  type: ContentType;
  rawText: string;
  refs?: RefItem[];          // when type === 'ref'
}

export interface RecognizeResult {
  type: ContentType;
  confidence: number;        // 0..1
  suggestedStep: StepId;
  parsed?: ParsedContent;
  matchedRules: string[];
}

export interface ImportSource {
  kind: 'paste' | 'file';
  filename?: string;
  extension?: string;        // e.g. 'bib', 'pdf', 'docx', 'txt'
  text: string;              // raw or extracted text
  file?: File;               // original File (for binary parsers)
}
