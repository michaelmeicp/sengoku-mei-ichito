import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.js';
import {HERO,CASTLES,TROOPS,FORMATIONS,OFFICERS,ROADS,FACTIONS} from '../data.js';
const normal=(seed=601)=>E.newGame({seed,difficulty:'standard'});
const offensive=(extra={})=>({type:'attack',from:'komaki',to:'inuyama',leader:'mei',deputy:'tokichiro',troop:'foot',formation:'scale',men:600,...extra});
const clone=structuredClone;
const outerJsonCoercion=(val)=>JSON.parse(JSON.stringify(val));
const rejectsAtomically=(s,cmd)=>{const before=JSON.stringify(s),prev=E.preview(s,cmd);assert.equal(prev.ok,false,'preview wrongly approves '+JSON.stringify(cmd));assert.ok(typeof prev.reason==='string'&&prev.reason.trim(),'no error reason');assert.throws(()=>E.apply(s,cmd),'invalid order applied: '+JSON.stringify(cmd));assert.equal(JSON.stringify(s),before,'invalid command mutated previous state')};
test('opening reproducibility, preview purity, legal and invalid commands atomic',()=>{
 const s=normal(),t=normal(),snapshot=JSON.stringify(s);assert.deepEqual(s,t);const a=offensive();
 for(const _ of [0,1,2]){const pr=E.preview(s,a);assert.ok(pr.ok,JSON.stringify(pr))}
 assert.equal(JSON.stringify(s),snapshot);
 const first=E.apply(s,a);assert.notDeepEqual(first,s);assert.deepEqual(first,E.apply(t,a));assert.equal(JSON.stringify(s),snapshot,'success must be immutable');assert.deepEqual(E.importSave(E.exportSave(first)),first,'serialization must preserve full game state');
 for(const x of [offensive({men:-1}),offensive({men:999999999}),offensive({from:'kiyosu',to:'ogaki'}),offensive({to:'kasugayama'}),offensive({to:'komaki'}),offensive({leader:'nobunaga'}),offensive({deputy:'mei'}),offensive({troop:'a-ghost'}),offensive({formation:'ghost'}),{type:'govern',castle:'kiyosu',policy:'market'},{type:'govern',castle:'komaki',policy:'forge-money'},{type:'diplomacy',faction:'mei',kind:'truce'},{type:'event',choice:'neither'},{type:'continue'}])rejectsAtomically(s,x);
});
test('saved payload entry points reject invalid saves with no changes to good state',()=>{
 const s=normal(),raw=E.exportSave(s);assert.deepEqual(E.importSave(raw),s);
 for(const bad of ['','{}','[]','null','{"version":999}',raw.slice(0,raw.length/2),'not-json'])assert.throws(()=>E.importSave(bad));
 assert.deepEqual(E.exportSave(s),raw);
});
test('all troop/formation combinations have legal opening previews or explicit reason; choices affect expected data',()=>{
 const s=normal(),result=[];const removeRaw=(v)=>Object.fromEntries(Object.entries(v).filter(([k])=>!['action','troop','formation'].includes(k)));
 for(const t of Object.keys(TROOPS))for(const f of Object.keys(FORMATIONS)){const z=E.preview(s,offensive({troop:t,formation:f}));assert.ok(z.ok,JSON.stringify(z));result.push(removeRaw(z))}
 assert.ok(new Set(result.map(z=>JSON.stringify(z))).size>=5);assert.ok(E.neighbors('komaki').includes('inuyama'));
});
test('state is serializable and numeric values stay finite through reference opening orders and recovery',()=>{
 const s=normal();let p=E.apply(s,{type:'govern',castle:'komaki',policy:'farm',officer:'tokichiro'});const pr=E.preview(p,offensive({deputy:undefined}));if(pr.ok)p=E.apply(p,offensive({deputy:undefined}));
 const inspect=x=>{if(typeof x==='number'){assert.ok(Number.isFinite(x));return}if(x&&typeof x==='object')for(const v of Object.values(x))inspect(v)};inspect(p);assert.deepEqual(outerJsonCoercion(p),p);
});
import {play} from './play-qa-campaign.mjs';
test('8 seeds x both policies: natural territory win and genuine defeat; each intermediate autosave must round trip',()=>{
 for(const seed of [1560,601,1,2,3,4,5,6])for(const [style,diff,want] of [['expansion','standard','won'],['reckless','hard','lost']]){
  const r=play(seed,diff,style);let s=r.start;
  for(const a of r.actions){s=E.apply(s,a);assert.deepEqual(E.importSave(E.exportSave(s)),s,'unloadable natural '+style+' / '+seed+' / '+s.turn)}
  assert.deepEqual(s,r.final);assert.equal(s.status,want);
  if(s.status==='won'){assert.ok(E.lands(s).length>=7&&s.castles.inabayama.owner===HERO&&s.turn>=12);rejectsAtomically(s,{type:'end'});s=E.apply(s,{type:'continue'});assert.equal(s.status,'free');const prevTurn=s.turn;s=E.apply(s,{type:'end'});assert.equal(s.turn,prevTurn+1)}
  else {assert.equal(E.lands(s).length,0);rejectsAtomically(s,{type:'end'});assert.ok(s.reports.some(r=>r.role==='defend' || r.defender===HERO))}
 }
});
test('AI, difficulty and unique meaningful event choices: no repeated free reward; compare independently equal seed',()=>{
 let easy=normal(),hard=E.newGame({seed:601,difficulty:'hard'});const seen=new Set();
 for(let j=0;j<38;j++){
  for(const s of [easy,hard])if(s.event){seen.add(s.event.id);const choices=s.event.choices.map(c=>({type:'event',choice:c.id})).filter(a=>E.preview(s,a).ok);
   assert.ok(choices.length>0);if(choices.length>=2){const extract=x=>JSON.stringify([x.gold,x.food,x.castles,x.treaties,x.ferryUntil]);assert.notEqual(extract(E.apply(s,choices[0])),extract(E.apply(s,choices[1])),'choices economically identical '+s.event.id)}
   rejectsAtomically(s,{type:'end'});const n=E.apply(s,choices.at(-1));assert.equal(n.event,null);rejectsAtomically(n,choices.at(-1));
   if(s===easy)easy=n;else hard=n}
  if(easy.status==='playing')easy=E.apply(easy,{type:'end'});
  if(hard.status==='playing')hard=E.apply(hard,{type:'end'});
 }
 assert.ok(seen.size>=6,'only '+seen.size+' events');assert.ok(easy.log.concat(hard.log).some(e=>e.kind==='world'));assert.notDeepEqual(easy.castles,hard.castles);
 assert.deepEqual(easy.officers.mei.owner,hard.officers.mei.owner);
});
test('diplomacy: paid truce prevents attack and repeat, upgrade and expiry; no gold lost on rejection',()=>{
 let s=normal();const ally={type:'diplomacy',faction:'oda',kind:'alliance'},treaty={type:'diplomacy',faction:'oda',kind:'truce'};
 rejectsAtomically(s,ally);const originalGold=s.gold,price=E.preview(s,treaty).costGold;s=E.apply(s,treaty);assert.equal(s.gold,originalGold-price);rejectsAtomically(s,offensive());rejectsAtomically(s,treaty);
 const term=s.treaties.oda.until;while(s.turn<=term){if(s.event)s=E.apply(s,{type:'event',choice:s.event.choices.find(e=>E.preview(s,{type:'event',choice:e.id}).ok).id});s=E.apply(s,{type:'end'})}
 assert.equal(s.treaties.oda,undefined);let z=normal();z=E.apply(z,{type:'diplomacy',faction:'azai',kind:'alliance'});assert.ok(E.economy(z).trade>0);rejectsAtomically(z,{type:'diplomacy',faction:'azai',kind:'alliance'});
});
test('field/siege casualty and food reconcile, newly won occupation moves instead of duplicating soldiers',()=>{
 const s=normal(),a=offensive({men:900}),p=E.preview(s,a),u=E.apply(s,a),r=u.reports[0];
 assert.equal(u.ap,s.ap-1);assert.equal(u.food,s.food-p.costFood);assert.ok(r.attackerLost>=0&&r.attackerLost<=a.men);assert.ok(r.defenderLost<=s.castles[a.to].troops);
 if(r.win){assert.equal(u.castles[a.from].troops,s.castles[a.from].troops-a.men);assert.equal(u.castles[a.to].troops,a.men-r.attackerLost);assert.equal(u.castles[a.to].owner,HERO)}
 else {assert.equal(u.castles[a.from].troops,s.castles[a.from].troops-r.attackerLost);assert.equal(u.castles[a.to].troops,s.castles[a.to].troops-r.defenderLost)}
 const bad=normal();bad.food=0;assert.ok(!E.preview(bad,a).ok&&E.preview(bad,a).reason.includes('糧'));rejectsAtomically(bad,a);bad.gold=0;rejectsAtomically(bad,{type:'govern',castle:'komaki',policy:'market'});
});
test('paired one-factor differences: field and siege not mere presentation; longer route changes food; weather/terrain matter',()=>{
 const s=normal(),run=(a,state=s)=>{const p=E.preview(state,a);assert.ok(p.ok,p.reason);return p};
 const a=offensive({men:700}),none=run({...a,deputy:undefined}),withDeputy=run(a),siege=run({...a,troop:'siege'}),horse=run({...a,troop:'horse'});
 assert.ok(withDeputy.attackPower>none.attackPower&&withDeputy.siegePower>none.siegePower);assert.ok(siege.siegePower>horse.siegePower);
 const form1=run({...a,formation:'spear'}),form2=run({...a,formation:'scale'});assert.notEqual(form1.attackPower,form2.attackPower);assert.notEqual(form1.siegePower,form2.siegePower);
 const dry=run({...a,troop:'gun'}),rain=run({...a,troop:'gun'},{...s,weather:'雨'});assert.ok(rain.attackPower<dry.attackPower);
 assert.ok(run({...a,men:800}).costFood>run({...a,men:500}).costFood);
 const other=run({...a,to:'kiyosu'});assert.notEqual(other.terrain,withDeputy.terrain);
 assert.notEqual(other.costFood,withDeputy.costFood,'different road lengths should change supply at equal force/season/troop');
});
test('economic opportunity cost: treasury, monthly recurring net and action cap',()=>{
 let s=normal();const before=E.economy(s),m={type:'govern',castle:'komaki',policy:'market'};
 let next=E.apply(s,m);assert.equal(next.gold,s.gold-E.POLICIES.market.gold+10,'城代市券回收 10 金');assert.ok(E.economy(next).gold>before.gold);assert.equal(next.ap,2);
 s=E.apply(next,{type:'govern',castle:'komaki',policy:'farm'});assert.ok(E.economy(s).produced>before.produced);
 s=E.apply(s,{type:'govern',castle:'komaki',policy:'fortify'});assert.equal(s.ap,0);rejectsAtomically(s,m);const after=E.economy(s),u=E.apply(s,{type:'end'});assert.equal(u.gold,s.gold+after.gold);assert.equal(u.ap,3);assert.equal(u.turn,s.turn+1);
});
test('save rejects mismatched protagonist, invalid integer bounds, phantom outcome, inconsistent occupied holdings',()=>{
 const raw=E.exportSave(normal());
 for(const mutate of [z=>{z.officers.mei.owner='oda'},z=>{z.gold=-2},z=>{z.ap=5000},z=>{z.castles.komaki.troops=1e12},z=>{delete z.castles.inuyama},z=>{z.status='won'},z=>{z.status='lost'},z=>{z.reports=[{title:'blank'}]},z=>{z.version=999}]){
 const v=JSON.parse(raw);mutate(v);assert.throws(()=>E.importSave(JSON.stringify(v)))}
});
