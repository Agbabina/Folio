import { cp, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const packageRoot = resolve('node_modules/mathjax');
const es5Directory = resolve(packageRoot, 'es5');
const sourceDirectory = existsSync(es5Directory) ? es5Directory : packageRoot;
const destinationDirectory = resolve('public/mathjax');

if (!existsSync(packageRoot)) {
  throw new Error('MathJax is not installed. Run pnpm install in folio.server first.');
}

await rm(destinationDirectory, { recursive: true, force: true });
await mkdir(destinationDirectory, { recursive: true });
await cp(sourceDirectory, destinationDirectory, { recursive: true });

console.log('MathJax browser components copied to public/mathjax.');
