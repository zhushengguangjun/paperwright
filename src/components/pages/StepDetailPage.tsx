import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';
import { readStepData, STEP_DIRS } from '@/storage/project-io';
import StepHeader from '@/components/step-detail/StepHeader';
import StepNav from '@/components/step-detail/StepNav';
import ImportWizard from '@/components/import/ImportWizard';
import MyNotes from '@/components/step-detail/MyNotes';
import StepActionBar from '@/components/step-detail/StepActionBar';
import VersionHistory from '@/components/common/VersionHistory';
import { OrganizerPanel } from '@/components/step-detail/OrganizerPanel';
import type { StepId } from '@/types/project';

export default function StepDetailPage() {
  const { stepId } = useParams<{ stepId: StepId }>();
  const navigate = useNavigate();
  const {
    currentProject,
    currentHandle,
    adapter,
    navigateStep,
    saveStepData,
    updateTrack,
  } = useAppStore();
  const [stepData, setStepData] = useState<unknown>({});
  const [notes, setNotes] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!currentHandle || !stepId) return;
    void readStepData(adapter, currentHandle, stepId).then(setStepData);
    adapter
      .readFile(currentHandle, `${STEP_DIRS[stepId]}/my-notes.md`)
      .then(setNotes)
      .catch(() => setNotes(''));
  }, [stepId, currentHandle, adapter]);

  if (!currentProject || !stepId || !currentHandle) {
    return (
      <div className="p-8">
        <button
          type="button"
          onClick={() => navigate('/project')}
          className="text-blue-600"
        >
          ← 返回甘特图
        </button>
      </div>
    );
  }

  const handleIngest = (result: any) => {
    setStepData((prev: unknown) => {
      const prevObj = (prev ?? {}) as any;
      const next: any = { ...prevObj };
      if (result.parsed?.refs?.length) {
        const existing: any[] = prevObj.items ?? [];
        next.items = [
          ...existing,
          ...result.parsed.refs.map((r: any, i: number) => ({
            id: `ref_${Date.now()}_${i}`,
            index: existing.length + i + 1,
            raw: r.raw,
            authors: r.authors,
            year: r.year,
            title: r.title,
            doi: r.doi,
            verifyStatus: 'pending',
          })),
        ];
        next.type = 'refs-table';
      } else if (result.type === 'paragraph' && result.parsed?.rawText) {
        const existing: any[] = prevObj.paragraphs ?? [];
        next.paragraphs = [
          ...existing,
          {
            id: `p_${Date.now()}`,
            humanSeed: '',
            aiDraft: result.parsed.rawText,
            status: 'draft',
            wordCount: result.parsed.rawText.length,
          },
        ];
        next.type = 'paragraph-wall';
      }
      return next;
    });
  };

  const notesPath = `${STEP_DIRS[stepId]}/my-notes.md`;

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow overflow-hidden">
        <StepHeader project={currentProject} stepId={stepId} />
        <div className="grid grid-cols-1 md:grid-cols-[140px_1fr_1fr_1fr]">
          <StepNav
            project={currentProject}
            currentStepId={stepId}
            onNavigate={(id) => {
              navigateStep(id);
              navigate(`/project/step/${id}`);
            }}
          />
          <div className="p-3 md:border-r border-r-0 md:border-b-0 border-b">
            <ImportWizard onIngest={handleIngest} />
          </div>
          <div className="p-3 md:border-r border-r-0 md:border-b-0 border-b bg-amber-50/30">
            <OrganizerPanel
              stepId={stepId}
              data={stepData}
              onChange={(next) => {
                setStepData(next);
                void saveStepData(stepId, next);
              }}
            />
          </div>
          <div className="p-3">
            <MyNotes
              initial={notes}
              onSave={(t) => {
                void adapter.writeFile(currentHandle, notesPath, t);
              }}
            />
          </div>
        </div>
        <StepActionBar
          onSaveVersion={() => useAppStore.getState().saveVersion('manual_save')}
          onShowHistory={() => setShowHistory(true)}
          onCompleteTrack={async () => {
            await updateTrack(stepId, 'humanTrack', { status: 'done', progress: 100 });
            await useAppStore.getState().saveVersion('track_complete');
          }}
        />
        {showHistory && <VersionHistory onClose={() => setShowHistory(false)} />}
      </div>
    </div>
  );
}
