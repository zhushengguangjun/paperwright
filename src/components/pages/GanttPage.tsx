import { Link } from 'react-router-dom';

export default function GanttPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">甘特图视图</h1>
        <p className="text-slate-500">此页面将在 Phase 5 实现（DualTrackGantt）。</p>
        <Link to="/" className="text-blue-600 hover:underline">← 返回项目列表</Link>
      </div>
    </div>
  );
}
