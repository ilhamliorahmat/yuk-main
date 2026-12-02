import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const rootDir = process.cwd();
const entryFile = path.resolve(rootDir, 'lib/android-bridge/quickjs-entry.ts');
const outFile = path.resolve(rootDir, 'android-host/app/src/main/assets/engines.js');

fs.mkdirSync(path.dirname(outFile), { recursive: true });

await build({
  entryPoints: [entryFile],
  outfile: outFile,
  bundle: true,
  format: 'iife',
  platform: 'neutral',
  target: ['es2020'],
  mainFields: ['module', 'main'],
  conditions: ['import', 'default'],
  minify: true,
  legalComments: 'none',
  banner: {
    js: '// Bundled Yuk Main game engines for QuickJS Android Host',
  },
});

const stat = fs.statSync(outFile);
console.log(`Bundled ${path.relative(rootDir, outFile)} (${(stat.size / 1024).toFixed(1)} KB)`);
