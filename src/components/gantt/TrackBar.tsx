import type { Track, TrackKind } from '@/types/project';
import GateIndicator from './GateIndicator';

interface Props {
  track: Track;
  kind: TrackKind;
  totalWeeks: number;
  onClick?: () => void;
}

export default function TrackBar({ track, kind, totalWeeks, onClick }: Props) {
  const left = ((track.startWeek - 1) / totalWeeks) * 100;
  const width = (track.durationWeeks / totalWeeks) * 100;
  const isAi = kind === 'ai';
  const bg = isAi
    ? 'linear-gradient(90deg, #2563eb, #60a5fa)'
    : 'linear-gradient(90deg, #ea580c, #fb923c)';
  return (
    <div className="relative h-7 bg-slate-100 rounded" onClick={onClick} role="button">
      <div
        className="absolute top-0 bottom-0 rounded flex items-center justify-center text-white text-[10px] font-semibold cursor-pointer"
        style={{ left: `${left}%`, width: `${width}%`, background: bg }}
      >
        <span className="truncate px-1">{isAi ? 'AI' : '我'} · {track.progress}%</span>
        {!isAi && <span className="ml-1"><GateIndicator gates={track.gates} /></span>}
      </div>
      <div className="absolute top-0 bottom-0" style={{ left: `${left + width * track.progress / 100}%` }}>
        <div className="w-0.5 h-full bg-white/70" />
      </div>
    </div>
  );
}
