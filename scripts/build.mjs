import { build } from 'esbuild';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const text = (path) => readFile(path, 'utf8');
const files = ['icon.svg', 'model/LICENSE.txt', 'model/provenance.json', 'fonts/OFL.txt'];
const model = await readFile('public/model/go2.glb');
const manifest = JSON.parse(await text('public/model/provenance.json'));
if (createHash('sha256').update(model).digest('hex') !== manifest.generated.sha256)
  throw new Error('Model differs from the reviewed build. Check the revision and model conversion.');

const { outputFiles } = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2022',
});
const js = outputFiles[0].text;
const css = await text('src/style.css');
const template = await text('index.html');
const notices =
  (await text('LICENSE')) +
  '\nThree.js\n' +
  (await text('THREE-LICENSE.txt')) +
  '\nUnitree model\n' +
  (await text('public/model/LICENSE.txt')) +
  '\nManrope\n' +
  (await text('public/fonts/OFL.txt'));
for (const folder of ['dist', 'artifacts/offline']) {
  for (const dir of ['model', 'fonts']) await mkdir(folder + '/' + dir, { recursive: true });
  for (const file of files) await copyFile('public/' + file, folder + '/' + file);
  await writeFile(folder + '/NOTICES.txt', notices);
}
await writeFile('dist/app.js', js);
await writeFile('dist/style.css', css);
await writeFile('dist/index.html', template);
await writeFile('dist/model/go2.glb', model);
await copyFile('public/fonts/Manrope.ttf', 'dist/fonts/Manrope.ttf');

// file:// cannot fetch a binary glTF. The offline download embeds it as a data URL.
const inlineCSS = css.replace(
  './fonts/Manrope.ttf',
  'data:font/ttf;base64,' + (await readFile('public/fonts/Manrope.ttf')).toString('base64'),
);
const offline = template
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + inlineCSS + '</style>')
  .replace(
    '<script src="./app.js"></script>',
    () =>
      '<script id="offline-model" type="application/octet-stream">data:model/gltf-binary;base64,' +
      model.toString('base64') +
      '</script><script>' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  );
await writeFile('artifacts/offline/index.html', offline);
console.log('Hosted site in dist/ and offline package in artifacts/offline/');
