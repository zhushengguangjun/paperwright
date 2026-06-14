interface Props {
  data: any;
  onChange: (next: any) => void;
}

export default function ChecklistOrganizer({ data, onChange }: Props) {
  const items: any[] = data?.items ?? [];

  const toggle = (id: string) => {
    onChange({
      type: 'checklist',
      items: items.map((it) => (it.id === id ? { ...it, checked: !it.checked } : it)),
    });
  };

  const updateLabel = (id: string, label: string) => {
    onChange({
      type: 'checklist',
      items: items.map((it) => (it.id === id ? { ...it, label } : it)),
    });
  };

  const add = () => {
    onChange({
      type: 'checklist',
      items: [
        ...items,
        { id: `item_${Date.now()}`, label: '新条目', checked: false },
      ],
    });
  };

  const done = items.filter((it) => it.checked).length;

  return (
    <div data-testid="organizer-checklist" className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-orange-700">终稿清单</h4>
        <span className="text-[10px] text-slate-500">
          <span>{done}</span>
          <span> / </span>
          <span>{items.length}</span>
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">暂无条目，点击下方添加</p>
      ) : (
        <ul className="space-y-1">
          {items.map((it, i) => (
            <li key={it.id ?? i} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={!!it.checked}
                onChange={() => toggle(it.id)}
              />
              <input
                value={it.label ?? ''}
                onChange={(e) => updateLabel(it.id, e.target.value)}
                className={`flex-1 px-1 py-0.5 border rounded ${
                  it.checked ? 'line-through text-slate-400' : ''
                }`}
              />
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={add}
        className="text-xs px-2 py-1 border border-dashed rounded w-full text-slate-500 hover:bg-amber-100"
      >
        ＋ 添加条目
      </button>
    </div>
  );
}
