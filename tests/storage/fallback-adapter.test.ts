import { describe, it, expect, beforeEach } from 'vitest';
import { FallbackAdapter } from '@/storage/fallback-adapter';

describe('FallbackAdapter (IndexedDB)', () => {
  let adapter: FallbackAdapter;
  beforeEach(() => {
    adapter = new FallbackAdapter();
    indexedDB.deleteDatabase('paperwright');
  });

  it('createProjectDir returns handle with dirName', async () => {
    const h = await adapter.createProjectDir('my-paper');
    expect(h.dirName).toBe('my-paper');
  });

  it('writeFile + readFile round-trips', async () => {
    const h = await adapter.createProjectDir('p1');
    await adapter.writeFile(h, 'project.json', '{"a":1}');
    expect(await adapter.readFile(h, 'project.json')).toBe('{"a":1}');
  });

  it('nested path works', async () => {
    const h = await adapter.createProjectDir('p2');
    await adapter.writeFile(h, 'dir/nested.txt', 'hello');
    expect(await adapter.readFile(h, 'dir/nested.txt')).toBe('hello');
  });

  it('listDir returns entries', async () => {
    const h = await adapter.createProjectDir('p3');
    await adapter.writeFile(h, 'a.txt', '1');
    await adapter.writeFile(h, 'b.txt', '2');
    const names = (await adapter.listDir(h, '')).map(e => e.name).sort();
    expect(names).toEqual(['a.txt', 'b.txt']);
  });

  it('exists true after write, false before', async () => {
    const h = await adapter.createProjectDir('p4');
    expect(await adapter.exists(h, 'x.txt')).toBe(false);
    await adapter.writeFile(h, 'x.txt', 'data');
    expect(await adapter.exists(h, 'x.txt')).toBe(true);
  });

  it('saveVersion + listVersions round-trip', async () => {
    const h = await adapter.createProjectDir('p5');
    await adapter.saveVersion(h, {
      versionId: 'v001', createdAt: '2026-06-15T10:00:00Z',
      trigger: 'manual_save', project: { id: 'p' }, stepData: {},
    });
    const list = await adapter.listVersions(h);
    expect(list).toHaveLength(1);
    expect(list[0].versionId).toBe('v001');
  });

  it('capabilities hasFileSystemAccess=false', () => {
    expect(adapter.capabilities().hasFileSystemAccess).toBe(false);
  });
});
