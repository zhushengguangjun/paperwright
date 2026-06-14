import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseBibtex } from '@/parser/bibtex-parser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const fixture = readFileSync(join(__dirname, 'fixtures/sample.bib'), 'utf8');

describe('bibtex parser', () => {
  it('parses 2 entries from sample fixture', () => {
    const refs = parseBibtex(fixture);
    expect(refs).toHaveLength(2);
  });

  it('extracts index starting at 1', () => {
    const refs = parseBibtex(fixture);
    expect(refs[0].index).toBe(1);
    expect(refs[1].index).toBe(2);
  });

  it('extracts title, author, year, doi', () => {
    const refs = parseBibtex(fixture);
    expect(refs[0].title).toContain('OBE');
    expect(refs[0].authors?.[0]).toContain('Wang');
    expect(refs[0].year).toBe(2023);
    expect(refs[0].doi).toContain('10.1109');
  });

  it('raw field contains original entry text', () => {
    const refs = parseBibtex(fixture);
    expect(refs[0].raw).toContain('@article');
  });

  it('empty input returns empty array', () => {
    expect(parseBibtex('')).toEqual([]);
  });
});
