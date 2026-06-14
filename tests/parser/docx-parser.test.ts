import { describe, it, expect, vi } from 'vitest';
import { parseDocx } from '@/parser/docx-parser';

vi.mock('mammoth', () => ({
  default: {
    convertToHtml: vi.fn().mockResolvedValue({ value: '<p>Hello <strong>world</strong></p>', messages: [] }),
  },
}));

describe('docx parser', () => {
  it('converts docx ArrayBuffer to plain text', async () => {
    const buffer = new ArrayBuffer(8);
    const text = await parseDocx(buffer);
    expect(text).toContain('Hello');
    expect(text).toContain('world');
    expect(text).not.toContain('<');   // HTML stripped
  });

  it('strips HTML tags', async () => {
    const buffer = new ArrayBuffer(8);
    const text = await parseDocx(buffer);
    expect(text).not.toContain('<p>');
    expect(text).not.toContain('<strong>');
  });
});
