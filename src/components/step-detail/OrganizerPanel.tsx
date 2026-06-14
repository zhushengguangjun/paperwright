import type { StepId } from '@/types/project';
import { ORGANIZER_REGISTRY } from '@/components/organizers/registry';

interface Props {
  stepId: StepId;
  data: unknown;
  onChange: (next: unknown) => void;
}

export function OrganizerPanel({ stepId, data, onChange }: Props) {
  const Org = ORGANIZER_REGISTRY[stepId];
  return (
    <div className="bg-amber-50 rounded p-3">
      <div className="text-[10px] uppercase font-bold text-amber-700 mb-2">
        🗂️ 区 2 · 内容整理
      </div>
      <Org data={data ?? {}} onChange={onChange} />
    </div>
  );
}
