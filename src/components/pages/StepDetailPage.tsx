import { Link, useParams } from 'react-router-dom';

export default function StepDetailPage() {
  const { stepId } = useParams<{ stepId: string }>();
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">步骤详情：{stepId}</h1>
        <p className="text-slate-500">此页面将在 Phase 6 实现（步骤详情/AI 协作面板）。</p>
        <Link to="/project" className="text-blue-600 hover:underline">← 返回甘特图</Link>
      </div>
    </div>
  );
}
