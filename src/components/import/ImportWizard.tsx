import { useState } from 'react';
import type { RecognizeResult, ImportSource, ContentType } from '@/types/import';
import type { StepId } from '@/types/project';
import { routeImport } from '@/parser/file-router';
import ImportEntry from './ImportEntry';
import RecognizePreview from './RecognizePreview';
import StructuredPreview from './StructuredPreview';

type Phase = 'entry' | 'recognizing' | 'recognize' | 'structured' | 'done';

export default function ImportWizard({ onIngest }: { onIngest: (result: RecognizeResult) => void }) {
  const [phase, setPhase] = useState<Phase>('entry');
  const [result, setResult] = useState<RecognizeResult | null>(null);

  const handleSource = async (source: ImportSource) => {
    setPhase('recognizing');
    const r = await routeImport(source);
    setResult(r);
    setPhase('recognize');
  };

  const changeType = (t: ContentType) => setResult((r) => (r ? { ...r, type: t } : r));
  const changeStep = (s: StepId) => setResult((r) => (r ? { ...r, suggestedStep: s } : r));

  return (
    <div className="space-y-2">
      {phase === 'entry' && <ImportEntry onSource={handleSource} />}
      {phase === 'recognizing' && <div className="text-xs text-slate-500 p-3">识别中…</div>}
      {phase === 'recognize' && result && (
        <RecognizePreview
          result={result}
          onChangeType={changeType}
          onChangeStep={changeStep}
          onConfirm={() => setPhase('structured')}
        />
      )}
      {phase === 'structured' && result?.parsed && (
        <StructuredPreview
          parsed={result.parsed}
          onConfirm={() => {
            onIngest(result);
            setPhase('done');
          }}
        />
      )}
      {phase === 'done' && <div className="text-xs text-green-700 p-3">✓ 已导入</div>}
    </div>
  );
}
