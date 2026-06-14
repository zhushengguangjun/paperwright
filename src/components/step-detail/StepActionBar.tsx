interface Props {
  onSaveVersion: () => void;
  onShowHistory: () => void;
  onCompleteTrack: () => void;
}

export default function StepActionBar({
  onSaveVersion,
  onShowHistory,
  onCompleteTrack,
}: Props) {
  return (
    <div className="bg-slate-50 p-2 rounded-b flex justify-between items-center">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onSaveVersion}
          className="px-3 py-1 bg-white border rounded text-xs"
        >
          💾 保存版本
        </button>
        <button
          type="button"
          onClick={onShowHistory}
          className="px-3 py-1 bg-white border rounded text-xs"
        >
          🕘 历史
        </button>
      </div>
      <button
        type="button"
        onClick={onCompleteTrack}
        className="px-4 py-1 bg-green-600 text-white rounded text-xs font-bold"
      >
        确认当前轨道完成
      </button>
    </div>
  );
}
