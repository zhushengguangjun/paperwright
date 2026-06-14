import { useState } from 'react';
import { useAppStore } from '@/store/app-store';
import { exportBackup, importBackup, type BackupBundle } from '@/domain/backup';

export default function BackupButtons() {
  const { adapter, currentHandle, openProject, setError } = useAppStore();
  const [busy, setBusy] = useState<null | 'export' | 'import'>(null);

  const doExport = async () => {
    if (!currentHandle) return;
    setBusy('export');
    try {
      const bundle = await exportBackup(adapter, currentHandle);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentHandle.dirName}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: unknown) {
      setError(`导出失败：${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const doImport = () => {
    if (busy) return;
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return;
      setBusy('import');
      try {
        const raw = JSON.parse(await f.text()) as BackupBundle;
        if (!raw.project || typeof raw.project !== 'object' || !raw.project.title) {
          throw new Error('备份文件格式不正确：缺少 project.title');
        }
        const dirName = `${raw.project.title.replace(/[^\w-]+/g, '-').slice(0, 30)}-restored`;
        const handle = await adapter.createProjectDir(dirName);
        await importBackup(adapter, handle, raw);
        await openProject(handle);
      } catch (e: unknown) {
        setError(`导入失败：${e instanceof Error ? e.message : String(e)}`);
      } finally {
        setBusy(null);
      }
    };
    inp.click();
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={doExport}
        disabled={!currentHandle || busy !== null}
        className="px-3 py-1 bg-white border rounded text-xs hover:bg-slate-50 disabled:opacity-40"
      >
        {busy === 'export' ? '导出中…' : '📤 导出备份'}
      </button>
      <button
        type="button"
        onClick={doImport}
        disabled={busy !== null}
        className="px-3 py-1 bg-white border rounded text-xs hover:bg-slate-50 disabled:opacity-40"
      >
        {busy === 'import' ? '导入中…' : '📥 导入备份'}
      </button>
    </div>
  );
}
