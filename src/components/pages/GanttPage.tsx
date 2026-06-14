import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';
import DualTrackGantt from '@/components/gantt/DualTrackGantt';

export default function GanttPage() {
  const navigate = useNavigate();
  const { currentProject, navigateStep, closeProject } = useAppStore();

  if (!currentProject) {
    return (
      <div className="p-8">
        <button onClick={() => navigate('/')} className="text-blue-600">← 返回项目列表</button>
        <p className="mt-4 text-slate-500">未打开项目</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-4">
          <div>
            <button onClick={() => { closeProject(); navigate('/'); }} className="text-sm text-slate-500">← 项目列表</button>
            <h1 className="text-xl font-bold">{currentProject.title}</h1>
            <p className="text-sm text-slate-500">截止 {currentProject.deadline} · 字段 {currentProject.field || '—'}</p>
          </div>
        </header>
        <DualTrackGantt
          project={currentProject}
          onNavigateStep={(stepId) => { navigateStep(stepId); navigate(`/project/step/${stepId}`); }}
        />
      </div>
    </div>
  );
}
