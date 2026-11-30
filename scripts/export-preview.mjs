import { cp, readFile, readdir, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const music = new URL('src/music/', root);
let preview = await readFile(new URL('dist/index.html', root), 'utf8');
// The repository preview sits beside the original MP3s. Keep the full build in dist.
for (const name of await readdir(music)) {
  if (!name.endsWith('.mp3')) continue;
  const data = await readFile(new URL(name, music), 'base64');
  const uri = 'data:audio/mpeg;base64,' + data;
  if (!preview.includes(uri)) throw new Error('Missing preview recording: ' + name);
  preview = preview.replaceAll(uri, './src/music/' + name);
}
await writeFile(new URL('preview.html', root), preview);
await cp(new URL('../synchronook-media/',import.meta.url), new URL('../dist/synchronook-media/',import.meta.url), {recursive:true});
await cp(new URL('../remy-media/',import.meta.url), new URL('../dist/remy-media/',import.meta.url), {recursive:true});
await cp(new URL('../bluecatch-media/',import.meta.url), new URL('../dist/bluecatch-media/',import.meta.url), {recursive:true});
await cp(new URL('../soundscape-media/',import.meta.url), new URL('../dist/soundscape-media/',import.meta.url), {recursive:true});
