import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/app-store';
import type { VersionSnapshot } from '@/storage/interface';

export default function VersionHistory({ onClose }: { onClose: () => void }) {
  const listVersions = useAppStore(s => s.listVersions);
  const restoreVersion = useAppStore(s => s.restoreVersion);
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);

  useEffect(() => {
    void listVersions().then(setVersions);
  }, [listVersions]);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg p-4 w-96 max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">版本历史</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            ✕
          </button>
        </div>
        {versions.length === 0 ? (
          <p className="text-sm text-slate-500">暂无版本</p>
        ) : (
          <ul className="space-y-1">
            {versions.map(v => (
              <li
                key={v.versionId}
                className="flex justify-between items-center p-2 border rounded text-xs"
              >
                <div>
                  <div className="font-semibold">{v.versionId}</div>
                  <div className="text-slate-400">
                    {new Date(v.createdAt).toLocaleString()} · {v.trigger}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await restoreVersion(v.versionId);
                    onClose();
                  }}
                  className="px-2 py-1 bg-blue-600 text-white rounded"
                >
                  恢复
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
