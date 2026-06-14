import type { RefItem } from '@/types/import';
import { parse as retorquereParse } from '@retorquere/bibtex-parser';

interface RawEntry {
  key?: string;
  type?: string;
  fields: Record<string, unknown>;
  raw?: string;
}

export function parseBibtex(bibText: string): RefItem[] {
  if (!bibText.trim()) return [];
  let entries: RawEntry[] = [];
  try {
    const result = retorquereParse(bibText);
    const parsed = (result?.entries ?? []) as Array<{
      key?: string;
      type?: string;
      fields?: Record<string, unknown>;
      input?: string;
    }>;
    entries = parsed.map(e => ({
      key: e.key,
      type: e.type,
      fields: e.fields ?? {},
      raw: e.input,
    }));
    if (entries.length === 0) {
      entries = naiveSplit(bibText);
    }
  } catch {
    entries = naiveSplit(bibText);
  }
  return entries.map((e, i) => toRefItem(e, i + 1));
}

function naiveSplit(text: string): RawEntry[] {
  return text.split(/(?=@\w+\{)/).map(chunk => {
    const fields: Record<string, unknown> = {};
    const titleMatch = chunk.match(/title\s*=\s*[{"]+([^}"]+)[}"]/i);
    const authorMatch = chunk.match(/author\s*=\s*[{"]+([^}"]+)[}"]/i);
    const yearMatch = chunk.match(/year\s*=\s*[{"]?(\d{4})[}"]?/i);
    const doiMatch = chunk.match(/doi\s*=\s*[{"]+([^}"]+)[}"]/i);
    if (titleMatch) fields.title = titleMatch[1].trim();
    if (authorMatch) fields.author = authorMatch[1].trim();
    if (yearMatch) fields.year = yearMatch[1];
    if (doiMatch) fields.doi = doiMatch[1].trim();
    return { fields, raw: chunk };
  }).filter(e => Object.keys(e.fields).length > 0);
}

function toRefItem(e: RawEntry, index: number): RefItem {
  const fields = e.fields ?? {};
  return {
    index,
    raw: e.raw ?? JSON.stringify(e),
    authors: formatAuthors(fields.author),
    year: typeof fields.year === 'string' && fields.year ? Number(fields.year) : undefined,
    title: typeof fields.title === 'string' ? fields.title : undefined,
    doi: typeof fields.doi === 'string' ? fields.doi : undefined,
  };
}

function formatAuthors(author: unknown): string[] | undefined {
  if (!author) return undefined;
  if (typeof author === 'string') {
    return author.split(/\s+and\s+|,\s*/).filter(Boolean);
  }
  if (Array.isArray(author)) {
    const out: string[] = [];
    for (const a of author) {
      if (typeof a === 'string') {
        if (a.trim()) out.push(a.trim());
      } else if (a && typeof a === 'object') {
        const obj = a as { firstName?: string; lastName?: string; literal?: string; name?: string };
        if (obj.literal) {
          out.push(String(obj.literal));
        } else {
          const parts = [obj.firstName, obj.lastName].filter(x => typeof x === 'string' && x.trim());
          if (parts.length) out.push(parts.join(' ').trim());
        }
      }
    }
    return out.length ? out : undefined;
  }
  return undefined;
}
