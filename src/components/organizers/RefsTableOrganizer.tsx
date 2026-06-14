interface Props {
  data: any;
  onChange: (next: any) => void;
}

const STATUS_LABEL: Record<string, string> = {
  pending: '⏳ 待核实',
  verified: '✅ 已核实',
  suspicious: '⚠️ 存疑',
};

const STATUS_TONE: Record<string, string> = {
  pending: 'text-slate-500',
  verified: 'text-green-700',
  suspicious: 'text-red-600',
};

export default function RefsTableOrganizer({ data, onChange }: Props) {
  const items: any[] = data?.items ?? [];

  const patchItem = (idx: number, patch: any) => {
    const nextItems = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChange({ type: 'refs-table', items: nextItems });
  };

  return (
    <div data-testid="organizer-refs-table" className="space-y-2">
      <h4 className="text-sm font-semibold text-orange-700">引用表</h4>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">暂无引用，从左侧粘贴 DOI/BibTeX 或上传 .bib</p>
      ) : (
        <table className="w-full text-xs">
          <thead className="text-[10px] text-slate-500 uppercase">
            <tr>
              <th className="text-left py-1 w-8">#</th>
              <th className="text-left py-1">条目</th>
              <th className="text-left py-1 w-24">核实状态</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={it.id ?? i} className="border-t border-amber-100">
                <td className="py-1 align-top">
                  <span>[</span>
                  <span>{it.index ?? i + 1}</span>
                  <span>]</span>
                </td>
                <td className="py-1">
                  <div className="font-medium">
                    <span>{(it.authors ?? []).join(', ') || '?'}</span>{' '}
                    <span>({it.year ?? '?'})</span>
                  </div>
                  {it.title ? <div className="text-slate-600">{it.title}</div> : null}
                  {it.doi ? <div className="text-[10px] text-slate-400">DOI: {it.doi}</div> : null}
                </td>
                <td className={`py-1 ${STATUS_TONE[it.verifyStatus] ?? 'text-slate-500'}`}>
                  <button
                    type="button"
                    onClick={() =>
                      patchItem(i, {
                        verifyStatus:
                          it.verifyStatus === 'pending'
                            ? 'verified'
                            : it.verifyStatus === 'verified'
                            ? 'suspicious'
                            : 'pending',
                      })
                    }
                    className="px-1 py-0.5 border rounded text-[10px]"
                  >
                    {STATUS_LABEL[it.verifyStatus] ?? it.verifyStatus ?? STATUS_LABEL.pending}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
