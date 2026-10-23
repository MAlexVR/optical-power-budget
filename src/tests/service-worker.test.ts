import { afterAll, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildServiceWorker } from '../../scripts/build-sw.mjs';
const scratches: string[] = [];
afterAll(async () => {
  await Promise.all(scratches.map((dir) => rm(dir, { recursive: true, force: true })));
});
describe('generated static offline resource manifest', () => {
  it('caches exact exported resources and changes identity only when bytes change', async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), 'optical-sw-test-'));
    scratches.push(cwd);
    await mkdir(path.join(cwd, 'out', '_next'), { recursive: true });
    await writeFile(path.join(cwd, 'out', 'index.html'), '<html>fixture</html>');
    await writeFile(path.join(cwd, 'out', '_next', 'chunk.js'), 'fixture');
    await writeFile(path.join(cwd, 'out', '_next', 'chunk.js.map'), 'not cached');
    const run = () => buildServiceWorker(path.join(cwd, 'out'));
    await run();
    const first = await readFile(path.join(cwd, 'out', 'sw.js'), 'utf8');
    expect(first).toContain('"/index.html"');
    expect(first).toContain('"/_next/chunk.js"');
    expect(first).not.toContain('chunk.js.map');
    expect(first).toContain('u.origin!==self.location.origin');
    expect(first).toContain("e.data==='ACTIVATE_UPDATE'");
    expect(first).toContain("k.startsWith('optical-budget-')");
    await run();
    expect(await readFile(path.join(cwd, 'out', 'sw.js'), 'utf8')).toBe(first);
    await writeFile(path.join(cwd, 'out', '_next', 'chunk.js'), 'updated');
    await run();
    expect(await readFile(path.join(cwd, 'out', 'sw.js'), 'utf8')).not.toBe(first);
  });
});
