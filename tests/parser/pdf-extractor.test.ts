import { describe, it, expect, vi } from 'vitest';
import { extractPdfText } from '@/parser/pdf-extractor';

vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '/mocked-worker.mjs' }));

vi.mock('pdfjs-dist', () => {
  const fakePage = {
    getTextContent: vi.fn().mockResolvedValue({
      items: [
        { str: 'Title ' }, { str: 'of doc' },
        { str: ' body text here' },
      ],
    }),
  };
  return {
    GlobalWorkerOptions: { workerSrc: '' },
    default: {
      GlobalWorkerOptions: { workerSrc: '' },
      getDocument: vi.fn().mockReturnValue({
        promise: Promise.resolve({ numPages: 1, getPage: () => Promise.resolve(fakePage) }),
      }),
    },
  };
});

describe('pdf extractor', () => {
  it('extracts concatenated text from all pages', async () => {
    const buffer = new ArrayBuffer(8);
    const text = await extractPdfText(buffer);
    expect(text).toContain('Title of doc');
    expect(text).toContain('body text');
  });
});
