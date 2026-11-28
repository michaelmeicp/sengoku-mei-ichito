/* Packages the same tactical modules into one downloadable HTML game. No build dependencies. */
import assert from 'node:assert/strict';
import {readFile, writeFile, readdir} from 'node:fs/promises';
import path from 'node:path';

const b64 = (mime, bytes) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64');
const modules = new Map();
async function moduleURI(file, stack=[]) {
  assert.ok(!stack.includes(file), 'Dependency cycle: ' + stack.concat(file).join(' → '));
  if(modules.has(file)) return modules.get(file);
  let source = await readFile(file, 'utf8');
  for(const [name,value] of Object.entries(art)) source=source.replaceAll(name,value);
  const locals = [...source.matchAll(/(['"])(\.\/[\w-]+\.js)\1/g)];
  for(const match of locals) {
    const url = await moduleURI(path.join(path.dirname(file),match[2]),[...stack,file]);
    source=source.replaceAll(match[0], match[1]+url+match[1]);
  }
  const url=b64('text/javascript;charset=utf-8',source);
  modules.set(file,url);
  return url;
}
const css=(await readFile('battlefield.css','utf8')).replaceAll('</style','<\\/style');
const assetPaths=['assets/cover.webp','assets/crest.svg', ...(await readdir('assets/portraits')).filter(n=>n.endsWith('.webp')).map(n=>'assets/portraits/'+n)];
const art={};
const tactical=(await readFile('battlefield.js','utf8'))+'\n'+css;
for(const file of assetPaths) {
  if (!tactical.includes(file)) continue;
  art['./'+file]=b64(file.endsWith('.svg')?'image/svg+xml':'image/webp',await readFile(file));
}
const boot=await moduleURI('battlefield.js');
const doc=`<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>戰國 梅一刀｜離線戰場</title>
<style>*{box-sizing:border-box}body{margin:0;background:#132022;color:#eee}button,input,select{font:inherit}#field{min-height:100dvh}${css}</style>
</head><body><main id="field"><p>戰場載入中…</p></main>
<noscript>請使用能執行 JavaScript 的瀏覽器開啟檔案。</noscript>
<script type="module">
import {mountBattlefield} from ${JSON.stringify(boot)};
const host=document.getElementById('field');
let stop;
function start(){stop=mountBattlefield({host,onExit:()=>{if(typeof stop==='function')stop();host.replaceChildren();const b=document.createElement('button');b.textContent='再進戰場';b.style.margin='1em';b.onclick=start;host.append(b);b.focus()}})}
start();
</script></body></html>`;
await writeFile(process.argv[2]??'play-offline.html',doc);
console.log('Standalone tactical HTML:',Buffer.byteLength(doc),'bytes,',modules.size,'embedded modules.');
