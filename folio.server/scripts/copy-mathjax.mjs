import { cp, mkdir, realpath, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const packagePath = resolve('node_modules/mathjax');
const destinationDirectory = resolve('public/mathjax');

if (!existsSync(packagePath)) {
  throw new Error('MathJax is not installed. Run pnpm install in folio.server first.');
}

// pnpm creates a symlink in node_modules. Resolve it before copying so
// Windows does not treat the package link as a non-directory source.
const packageRoot = await realpath(packagePath);

// MathJax 3 used an "es5" directory. MathJax 4 moved browser components
// (including tex-mml-chtml.js) to the package root.
const legacyEs5Directory = resolve(packageRoot, 'es5');
const sourceDirectory = existsSync(legacyEs5Directory)
  ? legacyEs5Directory
  : packageRoot;

const sourceStats = await stat(sourceDirectory);

if (!sourceStats.isDirectory()) {
  throw new Error('Expected MathJax browser components to be a directory: ' + sourceDirectory);
}

const componentEntry = resolve(sourceDirectory, 'tex-mml-chtml.js');

if (!existsSync(componentEntry)) {
  throw new Error('Could not find tex-mml-chtml.js in ' + sourceDirectory + '. Check the installed MathJax package version.');
}

// Replace the previous generated copy, then copy the contents of the
// resolved package directory into public/mathjax.
await rm(destinationDirectory, { recursive: true, force: true });
await mkdir(destinationDirectory, { recursive: true });
await cp(sourceDirectory, destinationDirectory, {
  recursive: true,
  dereference: true,
  force: true
});

console.log('MathJax browser components copied to public/mathjax.');
