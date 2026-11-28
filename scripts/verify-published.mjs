import {OFFICERS} from '../data.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base = new URL(process.argv[2] || 'https://michaelmeicp.github.io/sengoku-mei-ichito/');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const paths = ['','data.js','engine.js','app.js','cartography.js','styles.css','battlefield.js','battlefield-engine.js','battlefield.css','assets/crest.svg','assets/cover.webp',
 ...Object.keys(OFFICERS).map(id=>'assets/portraits/'+id+'.webp')];
const checks = await Promise.all(paths.map(async path => {
  const url = new URL(path,base);
  const res = await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
  assert.equal(res.status,200,url.href);
  assert.ok(new URL(res.url).host === base.host,path+' redirected to another host');
  const served = Buffer.from(await res.arrayBuffer());
  const local = await readFile(path || 'index.html');
  assert.equal(sha(served),sha(local),url.href+' differs from this release');
  return {url:url.href,status:res.status,bytes:served.length,sha256:sha(served)};
}));
console.log(JSON.stringify({checkedAt:new Date().toISOString(), checks},null,2));
