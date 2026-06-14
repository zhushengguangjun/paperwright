import type { Project, StepId } from '@/types/project';
import { getStep } from '@/domain/steps';
import { computeStepProgress } from '@/domain/track-progress';

export default function StepHeader({ project, stepId }: { project: Project; stepId: StepId }) {
  const step = getStep(stepId);
  const state = project.steps[stepId];
  const overall = computeStepProgress(state);
  const pendingGates = state.humanTrack.gates.filter((g) => !g.checked).length;
  const daysLeft = Math.ceil(
    (new Date(project.deadline).getTime() - Date.now()) / 86400000,
  );

  return (
    <div className="bg-slate-800 text-white p-3 rounded-t flex justify-between items-center">
      <div>
        <div className="text-[10px] text-slate-400">
          步骤 <span>{step.index}</span> / <span>6</span>
        </div>
        <div className="text-base font-bold">{step.label}</div>
      </div>
      <div className="flex gap-4 text-[10px]">
        <div className="text-center">
          <div className="text-slate-400">进度</div>
          <div className="font-bold text-sm">
            <span>{overall}</span>%
          </div>
        </div>
        <div className="text-center">
          <div className="text-slate-400">截止</div>
          <div
            className={`font-bold text-sm ${
              daysLeft <= 3 ? 'text-red-400' : 'text-amber-300'
            }`}
          >
            <span>{daysLeft}</span>d
          </div>
        </div>
        <div className="text-center">
          <div className="text-slate-400">卡点</div>
          <div
            className={`font-bold text-sm ${
              pendingGates > 0 ? 'text-red-400' : 'text-green-400'
            }`}
          >
            <span>{pendingGates}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
