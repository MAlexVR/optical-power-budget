import { readFile } from 'node:fs/promises';
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
  try {
    const p = JSON.parse(await readFile(`node_modules/${name}/package.json`, 'utf8'));
    console.log(`${name}\t${p.version}\t${p.license ?? 'check upstream'}`);
  } catch {
    console.log(`${name}\tNOT INSTALLED`);
  }
}
