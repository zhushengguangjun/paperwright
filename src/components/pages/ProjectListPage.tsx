import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';

export default function ProjectListPage() {
  const navigate = useNavigate();
  const { adapter, createProject, openProject, error } = useAppStore();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('2026-09-01');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [totalWeeks, setTotalWeeks] = useState(12);

  const handleCreate = async () => {
    await createProject({ title, deadline, startDate, totalWeeks });
    if (!useAppStore.getState().error) navigate('/project');
  };

  const handleOpen = async () => {
    const handle = await adapter.pickProjectDir();
    if (!handle) return;
    await openProject(handle);
    if (!useAppStore.getState().error) navigate('/project');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">PaperWright</h1>
        <p className="text-slate-500 mb-6">AI 辅助论文写作 · 双轨甘特图工作台</p>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded">{error}</div>}

        <div className="bg-white rounded-lg shadow p-6 space-y-3">
          <button onClick={() => setShowCreate(s => !s)} className="w-full px-4 py-3 bg-blue-600 text-white rounded font-medium hover:bg-blue-700">
            ＋ 新建论文项目
          </button>
          {showCreate && (
            <div className="space-y-2 border-t pt-3">
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="论文标题" className="w-full px-3 py-2 border rounded" />
              <div className="grid grid-cols-2 gap-2">
                <label className="text-sm">开始日期<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-2 py-1 border rounded" /></label>
                <label className="text-sm">截止日期<input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full px-2 py-1 border rounded" /></label>
              </div>
              <label className="text-sm block">总周数<input type="number" value={totalWeeks} onChange={e => setTotalWeeks(Number(e.target.value))} className="w-24 px-2 py-1 border rounded" /></label>
              <button onClick={handleCreate} disabled={!title} className="w-full px-4 py-2 bg-green-600 text-white rounded disabled:opacity-40">
                创建并打开
              </button>
            </div>
          )}
          <button onClick={handleOpen} className="w-full px-4 py-3 bg-slate-100 rounded font-medium hover:bg-slate-200">
            📁 打开已有项目文件夹
          </button>
          {!adapter.capabilities().hasFileSystemAccess && (
            <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded">
              ⚠ 当前浏览器不支持 File System Access API，已降级为 IndexedDB 模式（数据存浏览器内）。推荐使用 Chrome/Edge 以获得完整文件持久化。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
