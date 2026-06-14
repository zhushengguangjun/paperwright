export interface DirEntry {
  name: string;
  kind: 'file' | 'directory';
}

export interface ProjectHandle {
  dirName: string;
  raw: unknown;
}

export interface VersionSnapshot {
  versionId: string;
  createdAt: string;
  trigger: 'manual_save' | 'track_complete';
  project: unknown;
  stepData: Record<string, unknown>;
}

export interface StorageCapabilities {
  hasFileSystemAccess: boolean;
  supportsSubdirs: boolean;
  persistentAcrossSessions: boolean;
}

export interface FileSystemPort {
  pickProjectDir(): Promise<ProjectHandle | null>;
  createProjectDir(dirName: string): Promise<ProjectHandle>;
  readFile(handle: ProjectHandle, relPath: string): Promise<string>;
  writeFile(handle: ProjectHandle, relPath: string, content: string): Promise<void>;
  listDir(handle: ProjectHandle, relPath: string): Promise<DirEntry[]>;
  ensureDir(handle: ProjectHandle, relPath: string): Promise<void>;
  exists(handle: ProjectHandle, relPath: string): Promise<boolean>;
  saveVersion(handle: ProjectHandle, snapshot: VersionSnapshot): Promise<void>;
  listVersions(handle: ProjectHandle): Promise<VersionSnapshot[]>;
  capabilities(): StorageCapabilities;
}
