import type { FileSystemPort } from '@/storage/interface';
import { WebAdapter } from '@/storage/web-adapter';
import { FallbackAdapter } from '@/storage/fallback-adapter';

export function pickAdapter(): FileSystemPort {
  if (typeof window !== 'undefined') {
    const forceFallback = new URLSearchParams(window.location.search).get('storage') === 'fallback';
    if (!forceFallback && 'showDirectoryPicker' in window) return new WebAdapter();
  }
  return new FallbackAdapter();
}

export type { FileSystemPort, ProjectHandle, VersionSnapshot } from '@/storage/interface';
export { WebAdapter, FallbackAdapter };
