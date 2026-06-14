import { describe, it, expect } from 'vitest';
import { WebAdapter } from '@/storage/web-adapter';

class FakeFileHandle {
  constructor(private text: string) {}
  async getFile() { return { text: () => Promise.resolve(this.text) }; }
  async createWritable() {
    let buf = '';
    return { write: (c: string) => { buf = c; }, close: () => { this.text = buf; } };
  }
}

class FakeDirHandle {
  children = new Map<string, FakeFileHandle | FakeDirHandle>();
  constructor(public name = '') {}
  async getFileHandle(name: string, opts?: any) {
    let c = this.children.get(name);
    if (!c && opts?.create) { c = new FakeFileHandle(''); this.children.set(name, c); }
    if (!(c instanceof FakeFileHandle)) throw new Error('not a file');
    return c;
  }
  async getDirectoryHandle(name: string, opts?: any) {
    let c = this.children.get(name);
    if (!c && opts?.create) { c = new FakeDirHandle(name); this.children.set(name, c); }
    if (!(c instanceof FakeDirHandle)) throw new Error('not a dir');
    return c;
  }
  async *keys() { for (const k of this.children.keys()) yield k; }
}

describe('WebAdapter', () => {
  it('writeFile then readFile round-trips', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.writeFile(h, 'project.json', '{"a":1}');
    expect(await a.readFile(h, 'project.json')).toBe('{"a":1}');
  });

  it('nested path creates parent dirs', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.writeFile(h, '01-topic/ai-products/x.md', 'hi');
    expect(await a.readFile(h, '01-topic/ai-products/x.md')).toBe('hi');
  });

  it('listDir top-level entries', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.writeFile(h, 'a.txt', '1');
    await a.writeFile(h, 'b.txt', '2');
    const names = (await a.listDir(h, '')).map(e => e.name).sort();
    expect(names).toEqual(['a.txt', 'b.txt']);
  });

  it('saveVersion + listVersions round-trip', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.saveVersion(h, {
      versionId: 'v001', createdAt: '2026-06-15T10:00:00Z',
      trigger: 'manual_save', project: {}, stepData: {},
    });
    expect((await a.listVersions(h))[0].versionId).toBe('v001');
  });

  it('capabilities hasFileSystemAccess=true (instance flag)', () => {
    const a = new WebAdapter();
    expect(a.capabilities().hasFileSystemAccess).toBe(true);
  });
});
