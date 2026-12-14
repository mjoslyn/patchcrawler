// Builds Cloudflare Build Output (v1) for `cf deploy --prebuilt`:
// static files from public/ plus the leaderboard Worker in worker/index.js. No dependencies.
import { cpSync, mkdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';

const OUT = '.cloudflare/output/v1';
const W = `${OUT}/workers/default`;
const D1_ID = 'dfdbd607-03a9-4e93-a55d-6d97c6a506c5'; // D1 database "patchcrawler"

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${W}/bundle`, { recursive: true });
cpSync('public', `${W}/assets`, { recursive: true });
copyFileSync('worker/index.js', `${W}/bundle/index.js`);
writeFileSync(`${OUT}/config.json`, JSON.stringify({ buildContext: { isPreview: false } }));
writeFileSync(`${W}/worker.config.json`, JSON.stringify({
  name: 'patchcrawler',
  compatibilityDate: '2026-12-08',
  manifest: { type: 'complete', mainModule: 'index.js', modules: { 'index.js': { type: 'esm' } } },
  assets: { runWorkerFirst: ['/api/*'] },
  env: { ASSETS: { type: 'assets' }, DB: { type: 'd1', id: D1_ID } }
}, null, 2));
console.log('Built', W);
