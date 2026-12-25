// Bundles everything (code, styles, font) into one self-contained dist/index.html.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const js = await build({ entryPoints: [root + 'src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, legalComments: 'none' });
const font = (w) => readFileSync(`${root}node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64');
const faces = [600, 800].map((w) => `@font-face{font-family:Grandstander;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`).join('');
const css = await build({ stdin: { contents: readFileSync(root + 'src/style.css', 'utf8'), loader: 'css' }, minify: true, write: false });
const html = readFileSync(root + 'src/index.html', 'utf8')
  .replace('<!--NOTICE-->', '<!-- Be the Hill. Includes three.js (c) three.js authors, MIT License (https://threejs.org/license) and the Grandstander font (c) The Grandstander Project Authors, SIL Open Font License 1.1 (https://openfontlicense.org). Full texts: THIRD_PARTY_NOTICES.md -->')
  .replace('/*CSS*/', () => faces + css.outputFiles[0].text)
  .replace('/*JS*/', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/index.html', html);
console.log(`dist/index.html: ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
