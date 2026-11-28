/** Real Chrome mixed-mode: all game commands through user-facing controls, never assign page state or dispatch synthetic DOM events. */
import assert from 'node:assert/strict';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {setup,nap} from './play-qa-cdp.mjs';
import {driver} from './play-qa-ui-helpers.mjs';
import {choose} from './play-qa-campaign.mjs';
import * as E from '../engine.js';
const opt=process.env.QA_MODE||process.argv[2]||'all', K='umeshiro.campaign.v1', folder=process.env.QA_SCREEN_DIR||'docs/screenshots';
const msg=(name,v)=>console.log(name,JSON.stringify(v));
async function checkDim(width,height,mode){
 const b=await setup({width,height}),d=driver(b);let steps=0;const checks=[],images=[];
 const docState=()=>b.evaluate('JSON.parse(localStorage.getItem('+JSON.stringify(K)+'))');
 const open=()=>b.evaluate('!!document.querySelector("dialog[open]")');
 const close=async()=>{if(await open())await d.act('close')};
 const field=(f)=>'[data-field="'+f+'"]';
 const selected=f=>b.evaluate('document.querySelector('+JSON.stringify(field(f))+')?.value');
 const set=async(f,q)=>{if(String(q??'')!==String(await selected(f)))await d.select(f,q??'')};
 const fill=async(f,value)=>{if(String(value)!==String(await selected(f)))await d.fill(field(f),value)};
 const nav=async tab=>{await close();await d.act('nav',tab)};
 const image=async name=>{await b.evaluate('document.fonts.ready');await b.evaluate('Promise.all([...document.images].filter(x=>x.getClientRects().length).map(i=>i.decode().catch(()=>{})))');await nap(520);await b.screenshot(path.join(folder,name));images.push(name)};
 const fit=async where=>{const w=await b.evaluate('({canvas:document.documentElement.scrollWidth,window:innerWidth})');assert.ok(w.canvas<=w.window+1,where+' body overflow '+JSON.stringify(w))};
 const text=()=>d.rendered();
 async function start(hard=false){await b.navigate(b.url);await b.wait('document.querySelector("[data-act=new]")');await d.act('new');if(hard)await d.select('difficulty','hard');await d.act('launch');await b.wait('localStorage.getItem("'+K+'")');const x=await docState();assert.equal(x.turn,1);assert.equal(x.difficulty,hard?'hard':'standard');assert.equal(E.lands(x).length,1);await fit('new campaign');return x}
 async function command(a,{leave=false}={}){
  await close();const before=await docState();const expected=E.apply(before,a);
  if(a.type==='govern'){await nav('govern');await set('gov-city',a.castle);await set('gov-officer',a.officer);await d.act('govern',a.policy)}
  if(a.type==='diplomacy'){await nav('diplo');await d.act('to-diplo',a.faction);await d.act('do-diplo',a.kind)}
  if(a.type==='attack'){
   await nav('war');for(const name of ['from','to','leader','deputy','troop','formation'])await set('war-'+name,a[name]);await fill('war-men',a.men);await d.act('attack');
  }
  if(a.type==='transfer'){await nav('govern');await set('gov-city',a.from);await set('transfer-to',a.to);await fill('transfer-men',a.men);await d.act('transfer')}
  if(a.type==='end')await d.act('end');
  if(a.type==='event')await d.act('event',a.choice);
  if(a.type==='continue')await d.act('continue');
  const got=await docState();assert.deepEqual(got,expected,'UI action did not produce expected values: '+JSON.stringify(a)+' | '+(await text()).slice(-350));steps++;
  if(!leave)await close();return got;
 }
 async function through(hard,style){let s=await start(hard),n=0;while(s.status==='playing'&&n++<100){const a=choose(s,style);s=await command(a);if(a.type==='end')msg('month',{style,turn:s.turn,holdings:E.lands(s).length,status:s.status})}
  assert.equal(s.status,style==='expansion'?'won':'lost');if(s.status==='won'){assert.match(await text(),/霸業初成|霸業達成/);s=await command({type:'continue'});assert.equal(s.status,'free');const old=s.turn;s=await command({type:'end'});assert.equal(s.turn,old+1)}else{assert.match(await text(),/家運已盡|城門已閉/)}
  checks.push('natural '+style+' path through '+n+' UI actions, ending '+s.status+', turn '+s.turn);
 }
 try{
  if(mode==='win'||mode==='lose')await through(mode==='lose',mode==='win'?'expansion':'reckless');
  else{
   await start();
   for(const tab of ['map','govern','war','diplo','journal','officers']){await nav(tab);await fit(mode+' '+tab)}
   await nav('map');await b.click('[data-act="city"][data-val="inuyama"]');assert.ok((await text()).includes('犬山城'));await d.select('city-index','komaki');assert.ok((await text()).includes('小牧山城'));
   if(mode==='desktop'){await nav('map');await b.evaluate('window.scrollTo(0,0)');await image('01-map-desktop.png')}
   await nav('officers');await d.act('officer','mei');const info=await b.evaluate('document.querySelector("dialog").innerText');assert.match(info,/梅一刀/);assert.ok((info.match(/100/g)||[]).length>=5,'hero detail lacks capped stats '+info);assert.match(info,/一刀定陣/);for(const value of ['50/50','100/100','10/10'])assert.ok(info.includes(value),info);
   assert.ok((info.match(/S/g)||[]).length>=5);
   if(mode==='mobile')await image('02-officer-mobile.png');await close();checks.push('open 梅一刀 character sheet');
   if(mode==='compact'){
    const officers=Object.values(E.OFFICERS);assert.ok(officers.length>=48);
    const cards=()=>b.evaluate('Array.from(document.querySelectorAll("[data-act=officer]")).filter(n=>n.getClientRects().length).map(n=>n.dataset.val)');
    assert.ok((await cards()).length<=16,'first page loads full roster');
    const lastIndex=Math.ceil(officers.length/(await cards()).length)-1;await d.act('off-page',lastIndex);const lastIds=await cards();assert.ok(lastIds.length>0&&!lastIds.includes('mei'));
    await fill('off-query',E.OFFICERS.mei.name);assert.deepEqual(await cards(),['mei']);await fill('off-query','');
    for(const f of Object.keys(E.FACTIONS)){await set('off-faction',f);const want=officers.filter(o=>o.faction===f).map(o=>o.id).sort();assert.deepEqual((await cards()).sort(),want,'faction '+f)}
    await set('off-faction','all');
    for(const o of officers){await fill('off-query',o.name);assert.deepEqual(await cards(),[o.id],o.name+' should map one to one');await d.act('officer',o.id);
     const p=await b.evaluate('document.querySelector("dialog .portrait img")?.decode().then(()=>[document.querySelector("dialog .portrait img").naturalWidth,document.querySelector("dialog .portrait img").getAttribute("src"),document.querySelector("dialog").innerText])');
     assert.ok(p[0]>=250&&p[1].endsWith('/'+o.id+'.webp')&&p[2].includes(o.name)&&p[2].includes(o.skill.name)&&p[2].includes(o.skill.description),'mismatched dossier '+o.name);await fit('320px officer '+o.id);await close()
    }await fill('off-query','');checks.push('320px last page, 8 factions and '+officers.length+' searchable full portrait dossiers');
   }
   await command({type:'govern',castle:'komaki',policy:'market'});
   const a={type:'attack',from:'komaki',to:'inuyama',leader:'mei',deputy:'tokichiro',troop:'foot',formation:'scale',men:900};
   await nav('war');await fill('war-men',90000);assert.ok(await b.evaluate('document.querySelector("[data-act=attack]").disabled'),'impossible number not blocked by UI');
   await command(a,{leave:true});const outcome=(await docState()).reports[0];assert.ok(outcome.win&&outcome.fieldWon);const battle=await text();assert.ok(battle.includes('野戰')&&battle.includes('攻城'));if(mode==='desktop')await image('03-battle-desktop.png');await close();
   await command({type:'diplomacy',faction:'azai',kind:'alliance'});
   await command({type:'end'});let state=await docState();assert.ok(state.log.some(l=>l.kind==='world'||l.kind==='economy'));if(state.event)await command({type:'event',choice:state.event.choices.at(-1).id});const snapshot=await docState();
   await b.navigate(b.url);await d.act('resume');assert.deepEqual(await docState(),snapshot);await fit(mode+' after reload');
   const dl=await mkdtemp(path.join(tmpdir(),'mei-save-verification-'));try{
    await b.call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dl});await d.act('settings');await d.act('export');
    let f;for(let i=0;i<40&&!f;i++){f=(await readdir(dl)).find(x=>x.endsWith('.json'));if(!f)await nap(50)}assert.ok(f,'no physical save download');
    const raw=await readFile(path.join(dl,f),'utf8');assert.deepEqual(JSON.parse(raw),snapshot);
    await d.act('import');await d.fill(field('import-json'),'{ invalid');await d.act('confirm-import');assert.deepEqual(await docState(),snapshot);
    assert.match(await b.evaluate('document.querySelector("#import-error").innerText'),/保留|格式|解析/);
    await d.fill(field('import-json'),raw);await d.act('confirm-import');assert.deepEqual(await docState(),snapshot);assert.equal(await open(),false);
    await d.act('settings');await d.act('new');await d.act('close');assert.deepEqual(await docState(),snapshot);
    await d.act('settings');await d.act('new');await d.act('launch');assert.equal((await docState()).turn,1);
    await d.act('settings');await d.act('archives');await d.act('archive-load',0);assert.deepEqual(await docState(),snapshot);
    if(mode==='mobile'){
     const raw=await readFile(new URL('./play-qa-legacy-fixture.json',import.meta.url),'utf8'),legacy=JSON.parse(raw);await d.act('settings');await d.act('import');await d.fill(field('import-json'),raw);await d.act('confirm-import');const active=await docState();
     assert.deepEqual(active,E.importSave(raw));assert.equal(active.turn,legacy.turn);assert.deepEqual(active.reports,legacy.reports);assert.ok(Object.keys(active.officers).length>=48);checks.push('real 12-person v1 save restored through normal paste/import, 48+ active');
    }
    checks.push('actual JSON download & re-import, invalid JSON preserves, cancelling new game preserves, separately archived campaign reload');
   }finally{await rm(dl,{recursive:true,force:true})}
   checks.push('market, invalid number, assault + siege, alliance, rival month, event, reload');
  }
  const errors=b.events.filter(x=>x.method==='Runtime.exceptionThrown');assert.deepEqual(errors,[],'Chrome uncaught exception');await fit(mode);
  msg('PASS',{width,height,mode,steps,checks,images});
 }catch(e){msg('FAIL context',{width,mode,steps,digest:await d.digest().catch(()=>null),errors:b.events.filter(e=>e.method==='Runtime.exceptionThrown')});throw e}
 finally{await b.close()}
}
const modes=opt==='all'?['desktop','mobile','compact','win','lose']:opt.split(',');
for(const x of modes)await checkDim(x==='desktop'||x==='win'?1280:x==='compact'?320:390,x==='desktop'||x==='win'?900:844,x);
