/** Validate downloadable one-file HTML over file:// while remote networking is offline. */
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {setup,nap} from './play-qa-cdp.mjs';
const input=process.argv[2]||'play-offline.html',url=pathToFileURL(path.resolve(input)).href,b=await setup({width:390,height:844,url});
try{
 await b.call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await b.navigate(url);
 await b.wait('document.querySelectorAll("[data-bf-tile]").length===48');
 async function btn(a){await b.click('[data-bf-act='+JSON.stringify(a)+']')}
 async function tile(t){await b.click('[data-bf-tile='+JSON.stringify(t)+']')}
 const turn=()=>b.evaluate('Number(document.querySelector("[data-bf-round]").textContent)');
 const coords=(id)=>b.evaluate(`(()=>{const n=document.querySelector('[data-bf-piece=${id}]');return [+n.style.getPropertyValue('--x'),+n.style.getPropertyValue('--y')]})()`);
 const settled=()=>b.wait('document.querySelector("[data-bf-stage-status]").textContent!=="軍令執行中"');
 assert.equal(await turn(),1);assert.deepEqual(await coords('bows'),[1,1]);
 await tile('1,1');await btn('move');await tile('2,1');await btn('confirm');await settled();assert.deepEqual(await coords('bows'),[2,1]);
 await tile('2,1');await btn('attack');await tile('5,1');await btn('confirm');await settled();assert.match(await b.evaluate('document.querySelector("[data-bf-event-log] li")?.textContent'),/損兵/);
 await btn('end');await settled();assert.equal(await turn(),2);
 assert.equal(await b.evaluate('document.location.protocol'),'file:');
 assert.deepEqual(await b.evaluate("performance.getEntriesByType('resource').map(r=>r.name).filter(x=>/^https?:/.test(x))"),[]);
 await b.evaluate('Promise.all([...document.images].map(x=>x.decode()))');
 assert.deepEqual(b.events.filter(x=>x.method==='Runtime.exceptionThrown'),[]);
 if(process.env.QA_SCREEN_DIR)await b.screenshot(path.join(process.env.QA_SCREEN_DIR,'offline-play.png'));
 console.log('PASS file:// 390x844, remote-network offline, move/attack/end, image decode, zero HTTP resources');
}finally{await b.close()}
