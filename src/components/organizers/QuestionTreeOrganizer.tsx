interface Props {
  data: any;
  onChange: (next: any) => void;
}

export default function QuestionTreeOrganizer({ data, onChange }: Props) {
  const root = data?.root ?? { id: 'root', text: '研究主题（点击编辑）', children: [] };
  const update = (next: any) =>
    onChange({ type: 'question-tree', root: next, selectedLeafId: data?.selectedLeafId });

  return (
    <div data-testid="organizer-question-tree" className="space-y-2">
      <h4 className="text-sm font-semibold text-orange-700">问题树</h4>
      <input
        value={root.text ?? ''}
        onChange={(e) => update({ ...root, text: e.target.value })}
        className="w-full px-2 py-1 border rounded text-sm"
      />
      <p className="text-xs text-slate-500">
        {(root.children ?? []).length} 个分支
      </p>
    </div>
  );
}
