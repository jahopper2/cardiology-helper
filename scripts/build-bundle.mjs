#!/usr/bin/env node
/**
 * Zero-dependency ES-module bundler for Cardiology Helper.
 * Compiles index.html + styles/app.css + all imported ES modules into:
 *   1) dist/cardiology-helper-standalone.html  (includes light/dark :root theme fallbacks)
 *   2) Optional Antigravity interactive artifact (omits :root fallbacks per generative_ui)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ARTIFACT_OUT = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/cb9be4b5-8abb-4436-b404-99aa21c72f24/cardiology_helper.html';
const STANDALONE_OUT = path.join(ROOT, 'dist', 'cardiology-helper-standalone.html');

const orderedFiles = [];
const fileToVar = new Map();

function resolveMod(fromFile, spec) {
  return path.resolve(path.dirname(fromFile), spec);
}

function collectGraph(entryFile) {
  const abs = path.resolve(entryFile);
  if (fileToVar.has(abs)) return;
  fileToVar.set(abs, null); // mark visiting
  const code = fs.readFileSync(abs, 'utf8');
  const importRe = /^import\s+\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)['"];?/gm;
  let m;
  while ((m = importRe.exec(code)) !== null) {
    collectGraph(resolveMod(abs, m[2]));
  }
  const varName = `__mod_${orderedFiles.length}`;
  fileToVar.set(abs, varName);
  orderedFiles.push(abs);
}

function transformModule(abs) {
  let code = fs.readFileSync(abs, 'utf8');
  const exportsList = [];

  // Replace static named imports with destructuring from the bundled module var
  code = code.replace(/^import\s+\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)['"];?/gm, (_, names, spec) => {
    const depVar = fileToVar.get(resolveMod(abs, spec));
    const cleaned = names.replace(/\s+as\s+/g, ': ').trim();
    return `const { ${cleaned} } = ${depVar};`;
  });

  // Collect and strip `export ` keywords on declarations
  code = code.replace(/^export\s+(async\s+)?function\s+([A-Za-z0-9_$]+)/gm, (_, asyncKw, name) => {
    exportsList.push(name);
    return `${asyncKw || ''}function ${name}`;
  });
  code = code.replace(/^export\s+(const|let|var)\s+([A-Za-z0-9_$]+)/gm, (_, kind, name) => {
    exportsList.push(name);
    return `${kind} ${name}`;
  });

  const varName = fileToVar.get(abs);
  const retStmt = exportsList.length ? `return { ${exportsList.join(', ')} };` : '';
  return `const ${varName} = (() => {\n${code}\n${retStmt}\n})();`;
}

collectGraph(path.join(ROOT, 'app.js'));
const bundledJs = orderedFiles.map(transformModule).join('\n\n');
const safeBundledJs = bundledJs.replace(/<\/script>/gi, '<\\/script>');
if (/^(?:import|export)\s+/m.test(safeBundledJs)) {
  throw new Error('Bundled JS still contains top-level import/export statements');
}

const appCss = fs.readFileSync(path.join(ROOT, 'styles', 'app.css'), 'utf8');
const shellHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Replace external stylesheet and module script with inlined equivalents (function replacers avoid $&/$' expansion)
const standaloneHtml = shellHtml
  .replace('<link rel="stylesheet" href="./styles/app.css" />', () => `<style>\n${appCss}\n  </style>`)
  .replace('<script type="module" src="./app.js"></script>', () => `<script>\n${safeBundledJs}\n</script>`);

fs.mkdirSync(path.dirname(STANDALONE_OUT), { recursive: true });
fs.writeFileSync(STANDALONE_OUT, standaloneHtml, 'utf8');
console.log(`Built standalone bundle: ${STANDALONE_OUT} (${standaloneHtml.length} bytes)`);

// Antigravity artifact omits :root color fallbacks so host theme tokens drive light/dark mode
const artifactHtml = standaloneHtml.replace(
  /\s*<style>\s*:root\s*\{[\s\S]*?<\/style>/,
  ''
);

const forbidden = artifactHtml.match(/:root|100vh|h-screen|min-h-screen|vscode-/);
if (forbidden) {
  throw new Error(`Artifact HTML failed generative_ui hygiene check: found "${forbidden[0]}"`);
}

if (fs.existsSync(path.dirname(ARTIFACT_OUT))) {
  fs.writeFileSync(ARTIFACT_OUT, artifactHtml, 'utf8');
  console.log(`Built Antigravity artifact: ${ARTIFACT_OUT} (${artifactHtml.length} bytes)`);
}
