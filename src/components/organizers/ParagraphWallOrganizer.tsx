interface Props {
  data: any;
  onChange: (next: any) => void;
}

const STATUS_TONE: Record<string, string> = {
  draft: 'border-slate-300 bg-white',
  revised: 'border-amber-300 bg-amber-50',
  final: 'border-green-400 bg-green-50',
};

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  revised: '修订',
  final: '定稿',
};

export default function ParagraphWallOrganizer({ data, onChange }: Props) {
  const paragraphs: any[] = data?.paragraphs ?? [];

  const patch = (id: string, next: Partial<any>) => {
    onChange({
      type: 'paragraph-wall',
      paragraphs: paragraphs.map((p) => (p.id === id ? { ...p, ...next } : p)),
    });
  };

  return (
    <div data-testid="organizer-paragraph-wall" className="space-y-2">
      <h4 className="text-sm font-semibold text-orange-700">段落墙</h4>
      {paragraphs.length === 0 ? (
        <p className="text-xs text-slate-500">暂无段落，从左侧粘贴 AI 扩写或口述草稿</p>
      ) : (
        paragraphs.map((p, i) => (
          <div
            key={p.id ?? i}
            className={`rounded border p-2 ${STATUS_TONE[p.status] ?? STATUS_TONE.draft}`}
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] text-slate-500">
                <span>¶ </span>
                <span>{i + 1}</span>
                <span> · </span>
                <span>{p.wordCount ?? (p.aiDraft?.length ?? 0)} 字</span>
              </span>
              <select
                value={p.status ?? 'draft'}
                onChange={(e) => patch(p.id, { status: e.target.value })}
                className="text-[10px] border rounded px-1 py-0.5"
              >
                <option value="draft">{STATUS_LABEL.draft}</option>
                <option value="revised">{STATUS_LABEL.revised}</option>
                <option value="final">{STATUS_LABEL.final}</option>
              </select>
            </div>
            <textarea
              value={p.aiDraft ?? ''}
              onChange={(e) => patch(p.id, { aiDraft: e.target.value, wordCount: e.target.value.length })}
              className="w-full h-24 p-1 border rounded text-xs"
            />
            {p.humanSeed ? (
              <div className="mt-1 text-[10px] text-slate-500">口述种子：{p.humanSeed}</div>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}
