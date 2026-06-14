interface Props {
  data: any;
  onChange: (next: any) => void;
}

const SEVERITY_TONE: Record<string, string> = {
  blocker: 'border-red-500 bg-red-50 text-red-800',
  major: 'border-orange-400 bg-orange-50 text-orange-800',
  minor: 'border-amber-300 bg-amber-50 text-amber-800',
  nit: 'border-slate-300 bg-slate-50 text-slate-700',
};

const SEVERITY_LABEL: Record<string, string> = {
  blocker: '⛔ 阻断',
  major: '🔥 重大',
  minor: '⚠ 一般',
  nit: '💡 微调',
};

export default function IssueListOrganizer({ data, onChange }: Props) {
  const items: any[] = data?.items ?? [];

  const patch = (id: string, next: Partial<any>) => {
    onChange({
      type: 'issue-list',
      items: items.map((it) => (it.id === id ? { ...it, ...next } : it)),
    });
  };

  return (
    <div data-testid="organizer-issue-list" className="space-y-2">
      <h4 className="text-sm font-semibold text-orange-700">审稿意见清单</h4>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">暂无意见，从左侧粘贴审稿意见文本</p>
      ) : (
        <ul className="space-y-1">
          {items.map((it, i) => (
            <li
              key={it.id ?? i}
              className={`rounded border p-2 text-xs ${
                SEVERITY_TONE[it.severity] ?? SEVERITY_TONE.minor
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold">
                  <span>{SEVERITY_LABEL[it.severity] ?? it.severity}</span>
                </span>
                <label className="flex items-center gap-1 text-[10px]">
                  <input
                    type="checkbox"
                    checked={!!it.resolved}
                    onChange={(e) => patch(it.id, { resolved: e.target.checked })}
                  />
                  已处理
                </label>
              </div>
              <p className="whitespace-pre-wrap">{it.text ?? it.comment ?? ''}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
