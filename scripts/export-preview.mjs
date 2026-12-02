import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const bundled = await readFile(join(dist, 'index.html'), 'utf8');
const media = new Map();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Reuse the same media paths in the repository preview and on static hosts.
async function indexMedia(directory) {
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await indexMedia(path);
    else if (/^\.(?:glb|png|jpe?g|webp|gif|svg|mp3|wav|ogg|pdf|woff2?|otf|ttf)$/i.test(extname(path))) {
      media.set(hash(await readFile(join(root, path))), path);
    }
  }
}
await indexMedia('src');
await indexMedia('public/models');
const used = new Set();
const dataURI = /data:[\w.+/-]+;base64,[A-Za-z0-9+/=]+/g;
const pathURL = path => './' + path.split('/').map(encodeURIComponent).join('/');

function externalize(html, musicOnly = false) {
  return html.replace(dataURI, (uri) => {
    if (musicOnly && !uri.startsWith('data:audio/mpeg;')) return uri;
    const path = media.get(hash(Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64')));
    if (!path || (musicOnly && !path.startsWith('src/music/'))) return uri;
    used.add(path);
    return pathURL(path);
  });
}
const offline = externalize(bundled, true);
await writeFile(join(root, 'offline.html'), offline);
const fieldPhotos = '<script src="./soundscape-media/field-photos.js"></script>';
if (!bundled.includes(fieldPhotos)) throw Error('Missing offline Soundscape photo script');
const hosted = externalize(bundled).replace(fieldPhotos, '');
const entry = hosted.replace('<head>', '<head><script>if(location.protocol==="file:")location.replace("./offline.html"+location.search+location.hash)</script>');
await writeFile(join(root, 'preview.html'), entry);
await writeFile(join(dist, 'index.html'), entry);
const photos = await readFile(join(root, 'soundscape-media/field-photos.js'), 'utf8');
await writeFile(join(dist, 'offline.html'), bundled.replace(fieldPhotos, () => '<script>' + photos + '</script>'));
for (const path of used) {
  const dest = join(dist, path);
  await mkdir(dirname(dest), { recursive: true });
  await cp(join(root, path), dest);
}
for (const dir of ['synchronook-media','remy-media','bluecatch-media','soundscape-media']) {
  await cp(join(root, dir), join(dist, dir), { recursive: true });
}
