interface Props {
  data: any;
  onChange: (next: any) => void;
}

interface OutlineNode {
  id: string;
  label: string;
  level: number;
  children?: OutlineNode[];
}

function flatten(nodes: OutlineNode[], level = 0): { node: OutlineNode; level: number }[] {
  const out: { node: OutlineNode; level: number }[] = [];
  for (const n of nodes) {
    out.push({ node: n, level });
    if (n.children?.length) out.push(...flatten(n.children, level + 1));
  }
  return out;
}

export default function OutlineTreeOrganizer({ data, onChange }: Props) {
  const nodes: OutlineNode[] = data?.nodes ?? [];
  const rows = flatten(nodes);

  const patchLabel = (id: string, label: string) => {
    const map = (list: OutlineNode[]): OutlineNode[] =>
      list.map((n) =>
        n.id === id
          ? { ...n, label }
          : n.children?.length
          ? { ...n, children: map(n.children) }
          : n,
      );
    onChange({ type: 'outline-tree', nodes: map(nodes) });
  };

  return (
    <div data-testid="organizer-outline-tree" className="space-y-2">
      <h4 className="text-sm font-semibold text-orange-700">大纲树</h4>
      {rows.length === 0 ? (
        <p className="text-xs text-slate-500">暂无节点，可粘贴多级大纲（1. / 1.1 / …）</p>
      ) : (
        <ul className="space-y-1">
          {rows.map(({ node, level }, i) => (
            <li
              key={node.id ?? i}
              className="flex items-center gap-2 text-xs"
              style={{ paddingLeft: `${level * 12}px` }}
            >
              <span className="text-slate-400">{'—'.repeat(level + 1)}</span>
              <input
                value={node.label ?? ''}
                onChange={(e) => patchLabel(node.id, e.target.value)}
                className="flex-1 px-1 py-0.5 border rounded"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
