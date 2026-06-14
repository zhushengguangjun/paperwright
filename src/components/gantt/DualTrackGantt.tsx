import type { Project, StepId } from '@/types/project';
import { STEPS } from '@/domain/steps';
import { isStepUnlocked, computeStepProgress, nextBlockedStep } from '@/domain/track-progress';
import TrackBar from './TrackBar';
import TodayMarker from './TodayMarker';

interface Props {
  project: Project;
  onNavigateStep: (stepId: StepId) => void;
}

export default function DualTrackGantt({ project, onNavigateStep }: Props) {
  const { totalWeeks, startDate } = project.ganttConfig;
  const startMs = new Date(startDate).getTime();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const elapsedWeeks = Math.max(0, (Date.now() - startMs) / weekMs);
  const todayPercent = Math.min(100, (elapsedWeeks / totalWeeks) * 100);

  return (
    <div className="bg-white rounded-lg shadow p-4 relative min-w-[640px]">
      {/* header ruler */}
      <div className="grid gap-2 mb-2" style={{ gridTemplateColumns: '120px 1fr' }}>
        <div />
        <div className="grid text-[10px] text-slate-400" style={{ gridTemplateColumns: `repeat(${totalWeeks}, 1fr)` }}>
          {Array.from({ length: totalWeeks }, (_, i) => (
            <div key={i} className="text-center">W{i + 1}</div>
          ))}
        </div>
      </div>

      {STEPS.map(step => {
        const state = project.steps[step.id];
        const unlocked = isStepUnlocked(project, step.id);
        const blocked = !unlocked;
        const nextBlocked = nextBlockedStep(project, step.id);
        const overall = computeStepProgress(state);
        return (
          <div key={step.id} className="grid gap-2 mb-1" style={{ gridTemplateColumns: '120px 1fr' }}>
            <div className="text-xs">
              <div className="font-semibold"><span className="text-slate-400">{step.index}.</span> <span>{step.label}</span></div>
              <div className="text-slate-400">{overall}%</div>
            </div>
            <div className="relative space-y-0.5" style={{ opacity: blocked ? 0.4 : 1 }}>
              <TrackBar track={state.aiTrack} kind="ai" totalWeeks={totalWeeks} onClick={() => onNavigateStep(step.id)} />
              <TrackBar track={state.humanTrack} kind="human" totalWeeks={totalWeeks} onClick={() => onNavigateStep(step.id)} />
              {blocked && (
                <div className="absolute right-0 top-0 text-[9px] text-red-500">
                  等待：{nextBlocked ? STEPS.find(s => s.id === nextBlocked)?.label : '前序步骤'}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div className="absolute pointer-events-none" style={{ left: '120px', right: '1rem', top: '2rem', bottom: '1rem' }}>
        <TodayMarker weekPercent={todayPercent} />
      </div>
    </div>
  );
}
