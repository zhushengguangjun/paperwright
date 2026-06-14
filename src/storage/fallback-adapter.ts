import type {
  FileSystemPort, ProjectHandle, DirEntry, VersionSnapshot, StorageCapabilities,
} from '@/storage/interface';

const DB_NAME = 'paperwright';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withDb<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const store = db.transaction(STORE, mode).objectStore(STORE);
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export class FallbackAdapter implements FileSystemPort {
  private key(h: ProjectHandle, relPath: string) { return `${h.dirName}/${relPath}`; }

  async pickProjectDir(): Promise<ProjectHandle | null> {
    const dirName = prompt('Enter project folder name:') ?? '';
    return dirName ? this.createProjectDir(dirName) : null;
  }

  async createProjectDir(dirName: string): Promise<ProjectHandle> {
    return { dirName, raw: dirName };
  }

  async readFile(h: ProjectHandle, relPath: string): Promise<string> {
    return (await withDb<string | undefined>('readonly', s => s.get(this.key(h, relPath)))) ?? '';
  }

  async writeFile(h: ProjectHandle, relPath: string, content: string): Promise<void> {
    await withDb('readwrite', s => s.put(content, this.key(h, relPath)));
  }

  async listDir(h: ProjectHandle, relPath: string): Promise<DirEntry[]> {
    const allKeys = (await withDb<IDBValidKey[]>('readonly', s => s.getAllKeys())) as string[];
    const prefix = `${h.dirName}/${relPath ? relPath + '/' : ''}`;
    const names = new Set<string>();
    for (const k of allKeys) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const i = rest.indexOf('/');
      names.add(i === -1 ? rest : rest.slice(0, i));
    }
    return [...names].map(name => ({ name, kind: name.includes('.') ? 'file' as const : 'directory' as const }));
  }

  async ensureDir(h: ProjectHandle, relPath: string): Promise<void> {
    if (!relPath) return;
    await this.writeFile(h, `${relPath}/.gitkeep`, '');
  }
  async exists(h: ProjectHandle, relPath: string): Promise<boolean> {
    return (await withDb<number>('readonly', s => s.count(this.key(h, relPath)))) > 0;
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
    return { hasFileSystemAccess: false, supportsSubdirs: true, persistentAcrossSessions: true };
  }
}
