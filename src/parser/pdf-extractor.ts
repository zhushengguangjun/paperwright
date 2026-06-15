import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type GetDocumentFn = (args: { data: ArrayBuffer }) => { promise: Promise<PdfDocument> };

interface PdfDocument {
  numPages: number;
  getPage: (n: number) => Promise<PdfPage>;
}
interface PdfPage {
  getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
}

function resolveGetDocument(): GetDocumentFn {
  const ns = (pdfjsLib as { default?: { getDocument?: GetDocumentFn } });
  if (ns.default && typeof ns.default.getDocument === 'function') {
    return ns.default.getDocument;
  }
  const direct = (pdfjsLib as { getDocument?: GetDocumentFn }).getDocument;
  if (direct) return direct;
  throw new Error('pdfjs-dist getDocument unavailable');
}

export async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const getDocument = resolveGetDocument();
  const loadingTask = getDocument({ data: buffer });
  const doc = await loadingTask.promise;
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    parts.push(content.items.map(it => it.str ?? '').join(''));
  }
  return parts.join('\n').trim();
}
