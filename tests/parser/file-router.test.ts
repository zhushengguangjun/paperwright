import { describe, it, expect, vi } from 'vitest';
import { routeImport } from '@/parser/file-router';

vi.mock('@/parser/pdf-extractor', () => ({
  extractPdfText: vi.fn().mockResolvedValue('extracted pdf text'),
}));
vi.mock('@/parser/docx-parser', () => ({
  parseDocx: vi.fn().mockResolvedValue('extracted docx text'),
}));

describe('file-router routeImport', () => {
  it('routes .bib to literature with parsed refs', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'bib', filename: 'refs.bib',
      text: '@article{w2023,\n title={X},\n doi={10.1109/a}\n}',
    });
    expect(result.suggestedStep).toBe('literature');
    expect(result.type).toBe('ref');
    expect(result.parsed?.refs?.length).toBe(1);
  });

  it('routes .pdf through extractor then heuristic', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'pdf', filename: 'p.pdf', text: '',
      file: new File([''], 'p.pdf'),
    });
    expect(result.parsed?.rawText).toBe('extracted pdf text');
  });

  it('routes .docx through mammoth then heuristic', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'docx', filename: 'd.docx', text: '',
      file: new File([''], 'd.docx'),
    });
    expect(result.parsed?.rawText).toBe('extracted docx text');
  });

  it('routes plain text via heuristic only', async () => {
    const result = await routeImport({
      kind: 'paste', text: 'DOI:10.1109/xxx',
    });
    expect(result.type).toBe('ref');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('unknown extension: fall through to heuristic on raw text', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'md', filename: 'n.md', text: 'DOI:10.1109/y',
    });
    expect(result.type).toBe('ref');
  });
});
