import type { ImportSource, RecognizeResult, ParsedContent, RefItem } from '@/types/import';
import { recognize } from '@/parser/heuristic-recognizer';
import { parseBibtex } from '@/parser/bibtex-parser';
import { extractPdfText } from '@/parser/pdf-extractor';
import { parseDocx } from '@/parser/docx-parser';

export async function routeImport(source: ImportSource): Promise<RecognizeResult> {
  let text = source.text;
  let refs: RefItem[] | undefined;

  if (source.extension === 'bib') {
    refs = parseBibtex(text);
    return {
      type: 'ref', confidence: 0.98, suggestedStep: 'literature',
      matchedRules: ['*.bib'],
      parsed: { type: 'ref', rawText: text, refs },
    };
  }

  if (source.extension === 'pdf' && source.file) {
    text = await extractPdfText(await source.file.arrayBuffer());
  } else if (source.extension === 'docx' && source.file) {
    text = await parseDocx(await source.file.arrayBuffer());
  }

  const heur = recognize(text);
  const parsed: ParsedContent = { type: heur.type, rawText: text, refs };
  return { ...heur, parsed };
}
