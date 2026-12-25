import { describe, it, expect, beforeEach } from 'vitest';
import { useFS, childrenOf, resolvePath, pathOf, uniqueName, findChild, nodeSize, setViewingOs, withSystemNodes } from '../src/core/fs';

const fs = () => useFS.getState();
const N = () => useFS.getState().nodes;
beforeEach(() => fs().reset('tabby'));

describe('virtual file system', () => {
  it('has the Fruit HD layout', () => {
    setViewingOs('fruitx');
    expect(childrenOf(N(), 'root').map((n) => n.name).sort()).toEqual(['Applications', 'Finished', 'System', 'Tasks', 'Users']);
    expect(pathOf(N(), 'documents')).toBe('/Users/tabby/Documents');
    expect(childrenOf(N(), 'applications').map((n) => n.name).sort()).toEqual(['Autocomplete', 'Chesser', 'Crawford', 'Flyby', 'Gavel', 'InText', 'Pretenses', 'Sahara', 'Sorts', 'System Configuration']);
    setViewingOs(null);
  });
  it('each computer sees only its own copy of a game program', () => {
    setViewingOs('glasspanes');
    expect(childrenOf(N(), 'root').map((n) => n.name)).toContain('Games');
    expect(childrenOf(N(), 'games').map((n) => n.name).sort()).toEqual(['Autocomplete.exe', 'Chesser.exe', 'Crawford.exe', 'Flyby.exe', 'Gavel.exe', 'Pretenses.exe', 'Sorts.exe']);
    expect(childrenOf(N(), 'applications').map((n) => n.name)).not.toContain('Sorts');
    expect(findChild(N(), 'root', 'Games')).toBeTruthy();
    setViewingOs('fruitx');
    expect(childrenOf(N(), 'root').map((n) => n.name)).not.toContain('Games');
    expect(findChild(N(), 'root', 'Games')).toBeUndefined();
    // a name held by the other computer's file is still taken, so the two never clash
    expect(uniqueName(N(), 'root', 'Games')).toBe('Games 2');
    setViewingOs(null);
  });
  it('adds game programs to a file system saved by an older version', () => {
    const old = { ...N() }; delete old['app-sorts']; delete old['exe-sorts']; delete old.games;
    const fixed = withSystemNodes(old);
    expect(fixed['app-sorts']?.parent).toBe('applications');
    expect(fixed['exe-sorts']?.parent).toBe('games');
    expect(withSystemNodes(fixed)).toBe(fixed);
  });
  it('creates folders with unique names', () => {
    fs().createFolder('desktop'); fs().createFolder('desktop');
    expect(childrenOf(N(), 'desktop').map((n) => n.name).sort()).toEqual(['untitled folder', 'untitled folder 2']);
  });
  it('refuses to write into read-only folders', () => {
    const r = fs().createFolder('applications');
    expect(r.ok).toBe(false);
    expect(fs().createFile('system', 'x.txt', '').ok).toBe(false);
  });
  it('validates renames', () => {
    const id = (fs().createFile('desktop', 'a.txt', 'x') as any).ids[0];
    fs().createFile('desktop', 'b.txt', 'y');
    expect(fs().rename(id, 'b.txt').ok).toBe(false);
    expect(fs().rename(id, 'bad:name').ok).toBe(false);
    expect(fs().rename(id, '.hidden').ok).toBe(false);
    expect(fs().rename(id, 'c.txt').ok).toBe(true);
    expect(N()[id].name).toBe('c.txt');
    expect(fs().rename('tasks', 'Nope').ok).toBe(false);
  });
  it('moves, copies, trashes and puts back', () => {
    const id = (fs().createFile('desktop', 'a.txt', 'hello') as any).ids[0];
    expect(fs().move([id], 'documents').ok).toBe(true);
    expect(N()[id].parent).toBe('documents');
    const c = fs().copy([id], 'documents') as any;
    expect(N()[c.ids[0]].name).toBe('a copy.txt');
    expect(fs().trash([id]).ok).toBe(true);
    expect(N()[id].parent).toBe('trash');
    fs().putBack([id]);
    expect(N()[id].parent).toBe('documents');
    fs().trash([id]); fs().emptyTrash();
    expect(N()[id]).toBeUndefined();
  });
  it('asks before replacing on a name clash', () => {
    const a = (fs().createFile('desktop', 'same.txt', 'A') as any).ids[0];
    fs().createFile('documents', 'same.txt', 'B');
    const r = fs().move([a], 'documents');
    expect(r.ok).toBe(false);
    expect((r as any).code).toBe('exists');
    expect(fs().move([a], 'documents', { replace: true }).ok).toBe(true);
    expect(childrenOf(N(), 'documents').filter((n) => n.name === 'same.txt')).toHaveLength(1);
  });
  it('protects locked items and system folders', () => {
    const id = (fs().createFile('desktop', 'a.txt', 'x') as any).ids[0];
    fs().setProps(id, { locked: true });
    expect((fs().trash([id]) as any).code).toBe('locked');
    expect(fs().trash([id], true).ok).toBe(true);
    expect(fs().trash(['tasks']).ok).toBe(false);
    expect(fs().trash(['root']).ok).toBe(false);
  });
  it('makes aliases and resolves paths', () => {
    const id = (fs().createFile('documents', 'x.txt', 'x') as any).ids[0];
    const al = (fs().makeAlias([id]) as any).ids[0];
    expect(N()[al].target).toBe(id);
    expect(resolvePath(N(), '~/Documents')).toBe('documents');
    expect(resolvePath(N(), '/Tasks')).toBe('tasks');
    expect(resolvePath(N(), '/Users/tabby/Documents/x.txt')).toBe(id);
    expect(resolvePath(N(), '/nope')).toBeNull();
  });
  it('can’t move a folder into itself', () => {
    const f = (fs().createFolder('desktop', 'F') as any).ids[0];
    const g = (fs().createFolder(f, 'G') as any).ids[0];
    expect(fs().move([f], g).ok).toBe(false);
  });
  it('computes sizes and unique names', () => {
    fs().createFile('desktop', 'a.txt', 'héllo');
    expect(nodeSize(N(), findChild(N(), 'desktop', 'a.txt')!.id)).toBe(6);
    expect(uniqueName(N(), 'desktop', 'a.txt', 'copy')).toBe('a copy.txt');
  });
  it('undo restores the previous state', () => {
    const before = N();
    fs().checkpoint('test');
    fs().createFolder('desktop', 'Z');
    fs().doUndo();
    expect(N()).toBe(before);
  });
});
