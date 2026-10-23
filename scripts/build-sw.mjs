import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
      ),
    )
  ).flat();
}
export async function buildServiceWorker(directory = 'out') {
  const files = (await walk(directory)).filter(
    (f) => !f.endsWith('.map') && path.basename(f) !== 'sw.js',
  );
  const hash = createHash('sha256');
  for (const f of files.sort()) {
    const bytes = await readFile(f);
    const relative = path.relative(directory, f).split(path.sep).join('/');
    hash.update(`${relative}\0${bytes.length}\0`).update(bytes);
  }
  const cache = 'optical-budget-' + hash.digest('hex').slice(0, 16);
  const urls = files.map((f) => '/' + path.relative(directory, f).split(path.sep).join('/'));
  urls.push('/');
  await writeFile(
    path.join(directory, 'sw.js'),
    `const CACHE=${JSON.stringify(cache)};const URLS=${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS))));
self.addEventListener('message',e=>{if(e.data==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('optical-budget-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('/').then(r=>r||Response.error())));return;}if(URLS.includes(u.pathname))e.respondWith(caches.open(CACHE).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)));});
`,
  );
  return { cache, resourceCount: urls.length };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = await buildServiceWorker();
  console.log('Generated offline cache', result.cache, result.resourceCount, 'resources');
}
