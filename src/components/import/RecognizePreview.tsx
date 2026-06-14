import { useState } from 'react';
import type { RecognizeResult, ContentType } from '@/types/import';
import type { StepId } from '@/types/project';

const TYPE_LABELS: Record<ContentType, string> = {
  ref: '引用条目', summary: '综述/摘要', outline: '大纲/目录',
  paragraph: '段落扩写', 'review-issue': '审稿意见', topic: '问题树/方向',
};
const STEP_OPTIONS: StepId[] = ['topic', 'literature', 'skeleton', 'draft', 'review', 'final'];

export default function RecognizePreview({
  result, onConfirm, onChangeType, onChangeStep,
}: {
  result: RecognizeResult;
  onConfirm: () => void;
  onChangeType: (t: ContentType) => void;
  onChangeStep: (s: StepId) => void;
}) {
  const [userOverride, setUserOverride] = useState(false);
  const pct = Math.round(result.confidence * 100);
  const tone = pct >= 90 ? 'bg-green-100 text-green-800'
    : pct >= 70 ? 'bg-amber-100 text-amber-800'
    : 'bg-red-100 text-red-800';
  const requireManual = pct < 70;
  const canConfirm = !requireManual || userOverride;

  return (
    <div className="space-y-2 p-3 bg-blue-50 rounded">
      <div className="flex items-center justify-between">
        <span className={`text-xs px-2 py-0.5 rounded font-bold ${tone}`}>识别：{TYPE_LABELS[result.type]} · {pct}%</span>
        <span className="text-[10px] text-slate-500">→ 建议：{result.suggestedStep}</span>
      </div>
      {result.matchedRules.length > 0 && (
        <div className="text-[10px] text-slate-500">命中规则：{result.matchedRules.slice(0, 2).join(', ')}</div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs">类别
          <select
            value={result.type}
            onChange={(e) => {
              setUserOverride(true);
              onChangeType(e.target.value as ContentType);
            }}
            className="w-full px-1 py-0.5 border rounded"
          >
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-xs">归到步骤
          <select
            value={result.suggestedStep}
            onChange={(e) => {
              setUserOverride(true);
              onChangeStep(e.target.value as StepId);
            }}
            className="w-full px-1 py-0.5 border rounded"
          >
            {STEP_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <button
        type="button"
        onClick={onConfirm}
        disabled={!canConfirm}
        className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs disabled:opacity-40"
      >
        {requireManual
          ? (userOverride ? '✓ 已手动复核，确认入库' : '⚠ 置信度过低，请先手动调整类别或步骤')
          : '✓ 确认归类'}
      </button>
    </div>
  );
}
