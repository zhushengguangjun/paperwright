import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';
import DualTrackGantt from '@/components/gantt/DualTrackGantt';
import BackupButtons from '@/components/common/BackupButtons';

export default function GanttPage() {
  const navigate = useNavigate();
  const { currentProject, navigateStep, closeProject, error } = useAppStore();

  if (!currentProject) {
    return (
      <div className="p-8">
        <button onClick={() => navigate('/')} className="text-blue-600">← 返回项目列表</button>
        <p className="mt-4 text-slate-500">未打开项目</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <button onClick={() => { closeProject(); navigate('/'); }} className="text-sm text-slate-500 hover:text-slate-700">← 项目列表</button>
            <h1 className="text-xl font-bold">{currentProject.title}</h1>
            <p className="text-sm text-slate-500">截止 {currentProject.deadline} · 字段 {currentProject.field || '—'}</p>
          </div>
          <BackupButtons />
        </header>
        {error && (
          <div className="mb-3 p-3 bg-red-50 text-red-700 rounded text-sm">{error}</div>
        )}
        <div className="overflow-x-auto">
          <DualTrackGantt
            project={currentProject}
            onNavigateStep={(stepId) => { navigateStep(stepId); navigate(`/project/step/${stepId}`); }}
          />
        </div>
      </div>
    </div>
  );
}
