import mammoth from 'mammoth';

export async function parseDocx(buffer: ArrayBuffer): Promise<string> {
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
  return htmlToText(html);
}

function htmlToText(html: string): string {
  const withBreaks = html.replace(/<\/(p|div|h[1-6]|li)>/gi, '\n');
  return withBreaks.replace(/<[^>]+>/g, '').trim();
}
