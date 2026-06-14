import type { Gate } from '@/types/project';

export default function GateIndicator({ gates }: { gates: Gate[] }) {
  if (gates.length === 0) return null;
  const allChecked = gates.every(g => g.checked);
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded ${allChecked ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
      {allChecked ? '✓' : '📌'} {gates.length}
    </span>
  );
}
