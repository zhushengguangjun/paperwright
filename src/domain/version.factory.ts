import type { Project } from '@/types/project';
import type { VersionSnapshot } from '@/storage/interface';

export function nextVersionId(existing: { versionId: string }[]): string {
  const max = existing.reduce((m, v) => {
    const n = parseInt(v.versionId.replace(/\D/g, ''), 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `v${String(max + 1).padStart(3, '0')}`;
}

export function createVersionSnapshot(
  project: Project,
  stepData: Record<string, unknown>,
  existing: { versionId: string }[],
  trigger: 'manual_save' | 'track_complete',
): VersionSnapshot {
  return {
    versionId: nextVersionId(existing),
    createdAt: new Date().toISOString(),
    trigger,
    project,
    stepData,
  };
}
