/* Opens a clean Chrome using actual touch, mouse, and keyboard input. Only game DOM attributes are read. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {setup,nap} from './play-qa-cdp.mjs';
import {driver} from './play-qa-ui-helpers.mjs';
import {passive,solve} from './tactical-qa-policy.mjs';
import * as B from '../battlefield-engine.js';
const folder=process.env.QA_SCREEN_DIR||'/tmp/mei-tactical-qa';
const fixture=await readFile(new URL('./tactical-qa-48-campaign.json',import.meta.url),'utf8');
const legacy=JSON.parse(fixture),K='umeshiro.campaign.v1';
const desired=B.newBattle();
const v=solve(desired,{width:64}),l=passive(desired);
const label=(s)=>({playing:/第|戰鬥|回合/,won:/攻城成功|奪下本丸/,lost:/作戰失敗|軍勢敗退/}[s]);
const q=(k,val)=>'[data-bf-'+k+(val!==undefined?'='+JSON.stringify(String(val)):'')+']';
async function writeKey(b,key,code,windowsVirtualKeyCode){
 const o={key,code,windowsVirtualKeyCode,nativeVirtualKeyCode:windowsVirtualKeyCode};
 const text=key==='Enter'?'\r':key.length===1?key:'';
 await b.call('Input.dispatchKeyEvent',{type:'rawKeyDown',...o});
 if(text)await b.call('Input.dispatchKeyEvent',{type:'char',text,unmodifiedText:text,...o});
 await b.call('Input.dispatchKeyEvent',{type:'keyUp',...o});
 await nap(25);
}
const stateKey=(b)=>b.evaluate('localStorage.getItem('+JSON.stringify(K)+')');
const nLog=(s,o)=>console.log(s,JSON.stringify(o));
const keyboardSpec={ArrowUp:['ArrowUp','ArrowUp',38],ArrowDown:['ArrowDown','ArrowDown',40],ArrowLeft:['ArrowLeft','ArrowLeft',37],ArrowRight:['ArrowRight','ArrowRight',39],Enter:['Enter','Enter',13],' ':[' ','Space',32],Tab:['Tab','Tab',9]};
async function exercise(width,height,mobile,pass=false){
 const b=await setup({width,height}),d=driver(b);
 if(process.env.QA_REDUCED==='1')await b.call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});let actions=0;const results=[];
 const el=(selector)=>'document.querySelector('+JSON.stringify(selector)+')';
 const exists=async selector=>!!await d.exists(selector);
 const toggle=async(k,val)=>{const selector=q(k,val);await b.wait('Array.from(document.querySelectorAll('+JSON.stringify(selector)+')).some(n=>n.offsetWidth>0&&!n.disabled)');await b.clickVar('Array.from(document.querySelectorAll('+JSON.stringify(selector)+')).find(n=>n.offsetWidth>0&&!n.disabled)')};
 const stageText=()=>b.evaluate(el(q('stage-status'))+'?.textContent');
 const settled=()=>b.wait('('+el(q('stage-status'))+'?.textContent||"")!=="軍令執行中"');
 async function board(m){
  const got=await b.evaluate(`({units:[...document.querySelectorAll('[data-bf-piece]')].map(n=>[n.dataset.bfPiece,+n.style.getPropertyValue('--x'),+n.style.getPropertyValue('--y'),parseFloat(n.querySelector('.bf-piecehp').style.getPropertyValue('--hp'))]).sort(),gate:document.querySelector('[data-bf-gate] b').textContent,round:document.querySelector('[data-bf-round]').textContent,latest:document.querySelector('[data-bf-event-log] li').textContent})`);
  const expected=m.units.filter(B.isActive).map(u=>[u.id,u.x,u.y,u.hp/u.maxHp*100]).sort();
  assert.equal(got.units.length,expected.length,'rendered active unit count');
  for(let i=0;i<expected.length;i++){assert.deepEqual(got.units[i].slice(0,3),expected[i].slice(0,3),'legal command does not match visible unit coordinates');assert.ok(Math.abs(got.units[i][3]-expected[i][3])<1e-7,'visible health mismatch '+expected[i][0])}
  assert.equal(got.gate,m.gate.hp?m.gate.hp+'／'+m.gate.maxHp:'已破門');
  assert.equal(Number(got.round),m.round);assert.ok(got.latest.includes(m.log[0].text),'recent replay event missing');
  if(m.status!=='playing')assert.match(await stageText(),label(m.status));
 }

 const show=()=>b.evaluate('document.body.innerText');
 const check=async(desc)=>{const r=await b.evaluate('({w:innerWidth,sw:document.documentElement.scrollWidth,t:document.querySelectorAll("[data-bf-tile]").length})');assert.ok(r.sw<=r.w+1,desc+' horizontal overflow '+JSON.stringify(r));assert.equal(r.t,B.BOARD.width*B.BOARD.height||48);};
 const snap=async name=>{await b.evaluate('document.fonts.ready');await nap(150);await b.screenshot(path.join(folder,name));return name};
 async function installOld(){await b.navigate(b.url);await d.act('new');await d.act('launch');await d.act('settings');await d.act('import');await d.fill('[data-field="import-json"]',fixture);await d.act('confirm-import');assert.deepEqual(JSON.parse(await stateKey(b)),legacy);await d.act('settings');await d.act('title');}
 async function openBattle(){await d.act('battlefield');await b.wait('document.querySelectorAll("[data-bf-tile]").length >= 48');await check('opening');await board(desired);}
 async function apply(m,order,{key=false}={}){
  if(order.type==='end')await toggle('act','end');
  else{
   const u=m.units.find(x=>x.id===order.id),p=order.type==='attack'?(order.target==='gate'?m.gate:m.units.find(x=>x.id===order.target)):order;
   const s=[u.x,u.y],c=q('tile',s.join(','));
   if(key){
    // Enter the playfield through the real tab sequence, then arrow to the intended unit.
    const activeTile=()=>b.evaluate('document.activeElement.dataset.bfTile');
    let tile=await activeTile();for(let i=0;i<18&&!tile;i++){await d.key(...keyboardSpec.Tab);tile=await activeTile()}
    assert.ok(tile,'tab cannot reach the playfield');
    const walk=async (point,target)=>{
     for(let i=point[0];i!==target[0];i+=Math.sign(target[0]-i))await d.key(...keyboardSpec[target[0]>i?'ArrowRight':'ArrowLeft']);
     for(let i=point[1];i!==target[1];i+=Math.sign(target[1]-i))await d.key(...keyboardSpec[target[1]>i?'ArrowDown':'ArrowUp']);
     assert.equal(await activeTile(),target.join(','),'keyboard movement needs to reach selected tile');
    };
    await walk(tile.split(',').map(Number),s);nLog('KEY',{step:'focus',tile:s});
    assert.ok(await b.evaluate('document.activeElement.matches(":focus-visible")'),'board not visibly in keyboard focus');
    await writeKey(b,...keyboardSpec.Enter);nLog('KEY',{step:'selected'});
    assert.equal(await b.evaluate(el(c)+'.getAttribute("aria-pressed")'),'true','Enter does not select unit');
    await writeKey(b,'m','KeyM',77);await walk(s,[p.x,p.y]);
    await writeKey(b,...keyboardSpec.Enter);
    assert.ok(await exists(q('act','confirm')),'Enter must queue rather than immediately settle');
    await writeKey(b,...keyboardSpec.Enter);
   }else{
    await toggle('tile',s.join(','));
    await toggle('act',order.type);
    if(order.type!=='guard')await toggle('tile',[p.x,p.y].join(','));
   }
   if(!key&&await b.evaluate('!!('+el(q('act','confirm'))+' && !'+el(q('act','confirm'))+'.disabled)'))await toggle('act','confirm');
  }
  // The old campaign payload must remain byte-for-byte stable across every live action.
  assert.ok((await stateKey(b))===archived,'battle order touched saved campaign');
  const next=B.apply(m,order);await settled();await board(next);
  actions++;return next;
 }
 let archived=null;
 try{
  await b.navigate(b.url);assert.equal(await stateKey(b),null);await openBattle();await toggle('act','exit');assert.equal(await stateKey(b),null);
  await installOld();archived=await stateKey(b);
  await openBattle();nLog('OPEN',{width,height,pass,motion:process.env.QA_REDUCED==='1'?'reduce':'default'});
  assert.match(await show(),/回合|目標|奪關/);await snap(mobile?'04-tactical-touch.png':'05-tactical-desktop.png');
  let m=desired;const orders=pass?l.orders:v.orders;let keyboard=false,hasEnemy=false;
  if(mobile&&!pass){
   const arrow=desired.units.find(u=>u.id==='bows'),enemy=desired.units.find(u=>u.id==='rangers');
   await toggle('tile',[arrow.x,arrow.y].join(','));assert.ok(await b.evaluate(el(q('act','attack'))+'.disabled'),'out-of-range attack incorrectly enabled');
   await toggle('tile',[enemy.x,enemy.y].join(','));assert.match(await b.evaluate(el(q('status'))+'.textContent'),/射程|射線/);
   await toggle('act','move');await toggle('tile','2,1');await toggle('act','cancel');await board(desired);assert.notEqual(await stateKey(b),null);
   await b.evaluate("document.querySelector('.bf-stage').scrollIntoView({block:'center',behavior:'instant'})");await snap('09-tactical-commands.png');
  }
  for(const a of orders){
   const useKey=!mobile&&!keyboard&&a.type==='move';if(useKey)keyboard=true;
   const old=m;m=await apply(m,a,{key:useKey});if(a.type==='end'&&old.units.some(u=>u.side==='enemy'&&m.units.find(n=>n.id===u.id&&(n.x!==u.x||n.y!==u.y))))hasEnemy=true;
   if(a.type==='end'||useKey)nLog('PROGRESS',{width,pass,actions,round:m.round,keyboard:useKey});
  }
  assert.equal(m.status,pass?'lost':'won');await b.wait('('+label(m.status)+').test(document.body.innerText)');assert.ok(hasEnemy,'no qualifying enemy move during challenge');
  results.push(m.status,m.round);await snap(pass?'06-tactical-defeat.png':mobile?'08-tactical-touch-win.png':'07-tactical-win.png');
  await b.click('.bf-result [data-bf-act=retry]');await check('retry');await settled();await board(desired);assert.equal(await stateKey(b),archived);assert.doesNotMatch(await b.evaluate('document.querySelector("[data-bf-status]")?.textContent??""'),/敗北|勝利/);
  const unitCells=desired.units.map(u=>q('tile',[u.x,u.y].join(',')));assert.ok((await b.evaluate('['+unitCells.map(el).join(',')+'].every(Boolean)')),'retry board missing cells');
  await toggle('act','exit');await d.act('resume');assert.deepEqual(JSON.parse(await stateKey(b)),legacy);await d.act('nav','officers');assert.match(await show(),/48/);
  await d.act('officer','mei');const title=await b.evaluate('document.querySelector("dialog").innerText');assert.match(title,/梅一刀/);assert.ok((title.match(/100\/100/g)||[]).length>=6);assert.match(title,/50\/50/);assert.match(title,/10\/10/);
  assert.deepEqual(b.events.filter(x=>x.method==='Runtime.exceptionThrown'),[]);
  nLog('PASS',{width,height,terminal:results,actions,keyboard,oldSaveIntact:true});
 }catch(e){nLog('FAIL',{width,height,actions,digest:await d.digest().catch(()=>null),error:e.message,events:b.events.slice(-12)});await snap('failure-'+width+'.png').catch(()=>{});throw e}
 finally{await b.close()}
}
for(const a of (process.argv[2]||'mobile,desktop,lose').split(',')){if(a==='mobile')await exercise(390,844,true);else if(a==='lose')await exercise(390,844,true,true);else if(a==='desktop')await exercise(1280,900,false);else throw Error(a)}
