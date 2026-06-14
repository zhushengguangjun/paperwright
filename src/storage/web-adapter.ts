import type {
  FileSystemPort, ProjectHandle, DirEntry, VersionSnapshot, StorageCapabilities,
} from '@/storage/interface';

type FsDirHandle = any;

export class WebAdapter implements FileSystemPort {
  wrapExternal(dirHandle: FsDirHandle, dirName: string): ProjectHandle {
    return { dirName, raw: dirHandle };
  }

  async pickProjectDir(): Promise<ProjectHandle | null> {
    if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) return null;
    try {
      const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      return this.wrapExternal(handle, handle.name);
    } catch {
      return null;
    }
  }

  async createProjectDir(dirName: string): Promise<ProjectHandle> {
    const parent = await this.pickProjectDir();
    if (!parent) throw new Error('No parent directory selected');
    const child = await (parent.raw as FsDirHandle).getDirectoryHandle(dirName, { create: true });
    return this.wrapExternal(child, dirName);
  }

  private async resolveDir(root: FsDirHandle, relPath: string, create: boolean): Promise<FsDirHandle> {
    if (!relPath || relPath === '.') return root;
    let cur = root;
    for (const part of relPath.split('/').filter(Boolean)) {
      cur = await cur.getDirectoryHandle(part, { create });
    }
    return cur;
  }

  private split(relPath: string) {
    const i = relPath.lastIndexOf('/');
    return i === -1 ? { dir: '', file: relPath } : { dir: relPath.slice(0, i), file: relPath.slice(i + 1) };
  }

  async readFile(h: ProjectHandle, relPath: string): Promise<string> {
    const { dir, file } = this.split(relPath);
    const d = await this.resolveDir(h.raw as FsDirHandle, dir, false);
    const fh = await d.getFileHandle(file);
    return await (await fh.getFile()).text();
  }

  async writeFile(h: ProjectHandle, relPath: string, content: string): Promise<void> {
    const { dir, file } = this.split(relPath);
    const d = await this.resolveDir(h.raw as FsDirHandle, dir, true);
    const fh = await d.getFileHandle(file, { create: true });
    const w = await fh.createWritable();
    await w.write(content);
    await w.close();
  }

  async listDir(h: ProjectHandle, relPath: string): Promise<DirEntry[]> {
    const d = await this.resolveDir(h.raw as FsDirHandle, relPath, false);
    const out: DirEntry[] = [];
    for await (const name of d.keys()) {
      out.push({ name, kind: name.includes('.') ? 'file' : 'directory' });
    }
    return out;
  }

  async ensureDir(h: ProjectHandle, relPath: string): Promise<void> {
    await this.resolveDir(h.raw as FsDirHandle, relPath, true);
  }

  async exists(h: ProjectHandle, relPath: string): Promise<boolean> {
    try { await this.readFile(h, relPath); return true; } catch { return false; }
  }

  async saveVersion(h: ProjectHandle, snapshot: VersionSnapshot): Promise<void> {
    await this.writeFile(h, `.versions/${snapshot.versionId}.json`, JSON.stringify(snapshot, null, 2));
  }

  async listVersions(h: ProjectHandle): Promise<VersionSnapshot[]> {
    const entries = await this.listDir(h, '.versions');
    const out: VersionSnapshot[] = [];
    for (const e of entries) {
      if (!e.name.endsWith('.json')) continue;
      try { out.push(JSON.parse(await this.readFile(h, `.versions/${e.name}`))); } catch { /* skip */ }
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  capabilities(): StorageCapabilities {
    const hasFsaa = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
    return { hasFileSystemAccess: true, supportsSubdirs: true, persistentAcrossSessions: hasFsaa };
  }
}
