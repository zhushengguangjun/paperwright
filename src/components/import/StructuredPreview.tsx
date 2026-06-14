import type { ParsedContent } from '@/types/import';

export default function StructuredPreview({ parsed, onConfirm }: {
  parsed: ParsedContent; onConfirm: () => void;
}) {
  return (
    <div className="space-y-2 p-3 bg-amber-50 rounded">
      <div className="text-[10px] uppercase font-bold text-amber-700">结构化预览（可改）</div>
      {parsed.refs && parsed.refs.length > 0 ? (
        <ul className="text-xs space-y-1 max-h-40 overflow-y-auto">
          {parsed.refs.map(r => (
            <li key={r.index} className="flex justify-between border-b border-amber-100 pb-1">
              <span className="truncate">[{r.index}] {r.authors?.[0] ?? '?'} ({r.year ?? '?'}) {r.title ?? ''}</span>
              <span className="text-[10px] text-slate-500">{r.doi ?? ''}</span>
            </li>
          ))}
        </ul>
      ) : (
        <pre className="text-xs whitespace-pre-wrap max-h-40 overflow-y-auto bg-white p-2 rounded">{parsed.rawText.slice(0, 500)}{parsed.rawText.length > 500 ? '...' : ''}</pre>
      )}
      <button onClick={onConfirm} className="w-full px-3 py-1 bg-green-600 text-white rounded text-xs font-bold">
        ✓ 确认导入
      </button>
    </div>
  );
}
