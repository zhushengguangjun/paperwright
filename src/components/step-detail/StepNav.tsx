import type { Project, StepId } from '@/types/project';
import { STEPS } from '@/domain/steps';
import { isStepUnlocked } from '@/domain/track-progress';

interface Props {
  project: Project;
  currentStepId: StepId;
  onNavigate: (id: StepId) => void;
}

export default function StepNav({ project, currentStepId, onNavigate }: Props) {
  return (
    <nav className="bg-slate-100 p-2 rounded text-xs space-y-1">
      <div className="text-[9px] text-slate-400 uppercase">6 步</div>
      {STEPS.map((s) => {
        const unlocked = isStepUnlocked(project, s.id);
        const isCurrent = s.id === currentStepId;
        return (
          <button
            key={s.id}
            type="button"
            disabled={!unlocked && !isCurrent}
            onClick={() => onNavigate(s.id)}
            className={`w-full text-left px-2 py-1 rounded ${
              isCurrent
                ? 'bg-blue-600 text-white font-bold'
                : unlocked
                ? 'hover:bg-slate-200'
                : 'text-slate-300 cursor-not-allowed'
            }`}
          >
            <span>{s.index}. </span>
            <span>{s.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
