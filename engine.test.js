// Engine-owned tests. Mutable fixtures explicitly isolate mechanics; campaign replay tests use legal orders only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {play} from './scripts/play-qa-campaign.mjs';
import * as G from './engine.js';
const opening=(v={})=>({type:'attack',from:'komaki',to:'kiyosu',leader:'mei',deputy:'tokichiro',troop:'gun',formation:'scale',men:850,...v});
const passEvent=s=>s.event?G.apply(s,{type:'event',choice:s.event.choices.find(c=>G.preview(s,{type:'event',choice:c.id}).ok).id}):s;
const next=s=>G.apply(passEvent(s),{type:'end'});
const rejected=(s,a)=>{const old=JSON.stringify(s);assert.equal(G.preview(s,a).ok,false);assert.throws(()=>G.apply(s,a));assert.equal(JSON.stringify(s),old)};
const map=x=>Object.keys(x);
test('historical cast, connected strategic graph, immutable exact-name full-cap protagonist',()=>{
 for(const difficulty of ['standard','hard']){const s=G.newGame({difficulty});assert.equal(G.validate(s),true);assert.deepEqual(G.lands(s),['komaki']);assert.equal(G.availableOfficers(s).includes('mei'),true);assert.equal(G.OFFICERS.mei.name,'梅一刀');assert.equal(G.OFFICERS.mei.skill.name,'一刀定陣');assert.deepEqual([...new Set(Object.values(G.OFFICERS.mei.stats))],[G.CAPS.stat]);assert.deepEqual([...new Set(Object.values(G.OFFICERS.mei.apt))],[G.CAPS.apt]);for(const k of ['level','mastery','skillLevel'])assert.equal(G.OFFICERS.mei[k],G.CAPS[k]);}
 assert.throws(()=>G.OFFICERS.mei.stats.lead=1);assert.equal(map(G.OFFICERS).length,48);assert.equal(map(G.FACTIONS).length,8);let visited=new Set(['komaki']);for(const x of visited)for(const n of G.neighbors(x))visited.add(n);assert.equal(visited.size,12);assert.equal(G.ROADS.length,new Set(G.ROADS.map(x=>[...x].sort().join('-'))).size);
});
test('illegal commands are atomic; success and previews preserve the previous state',()=>{
 const s=G.newGame();const old=structuredClone(s);const a=opening();
 for(const v of [{men:NaN},{men:-3},{men:1.2},{men:s.castles.komaki.troops},{leader:'nobunaga'},{deputy:'mei'},{to:'sunpu'},{to:'komaki'},{troop:'__proto__'},{formation:'no'}])rejected(s,{...a,...v});
 assert.equal(G.preview(s,a).ok,true);const t=G.apply(s,a);assert.deepEqual(s,old);assert.notDeepEqual(t,s);assert.ok(t.officers.mei.used&&t.officers.tokichiro.used);assert.deepEqual(G.apply(s,a),t);
 rejected(t,{type:'govern',castle:'komaki',policy:'farm',officer:'mei'});assert.ok(G.availableOfficers(next(t)).includes('mei'));
});
test('the player pays the exact mobilisation and cannot move an army twice through newly occupied land',()=>{
 const s=G.newGame(),a=opening(),p=G.preview(s,a),t=G.apply(s,a),r=t.reports[0];
 assert.equal(r.win,true);assert.equal(t.food,s.food-p.costFood);assert.equal(t.ap,s.ap-1);assert.equal(t.castles.komaki.troops,s.castles.komaki.troops-a.men);assert.equal(t.castles.kiyosu.troops,a.men-r.attackerLost);assert.equal(t.officers.nobunaga.owner,'mei');assert.ok(t.officers.nobunaga.used);assert.equal(t.castles.kiyosu.owner,'mei');
 assert.match(G.preview(t,opening({from:'kiyosu',to:'ogaki'})).reason,/整編/);assert.ok(r.lines.some(x=>x.includes('野戰｜'))&&r.lines.some(x=>x.includes('攻城｜'))&&r.lines.some(x=>x.includes('點兵｜')));assert.ok(r.lines.some(x=>x.includes('野戰 +19%')));
});
test('separate field and siege resolution; winning a skirmish is not possession',()=>{
 const s=G.newGame();s.castles.kiyosu.troops=120;s.castles.kiyosu.wall=100;
 const a=opening({men:230,troop:'horse',formation:'spear',deputy:null});const p=G.preview(s,a);assert.equal(p.fieldOdds,100);assert.equal(p.siegeOdds,0);
 const t=G.apply(s,a),r=t.reports[0];assert.ok(r.fieldWon&&!r.win);assert.equal(t.castles.kiyosu.owner,'oda');assert.ok(t.castles.kiyosu.wall<100);assert.ok(t.castles.kiyosu.troops<120);assert.equal(t.castles.komaki.troops,s.castles.komaki.troops-r.attackerLost);
 const tiny=G.apply(G.newGame(),opening({men:80}));assert.ok(!tiny.reports[0].fieldWon);assert.ok(!tiny.reports[0].lines.some(line=>line.startsWith('攻城｜')));
});
test('48 numerical skill vectors, real conditional proc, reduced deputy contribution and distinct logistics',()=>{
 const s=G.newGame();const signatures=new Set();
 for(const id of map(G.OFFICERS)){s.officers[id].owner='mei';
 const signature=[];for(const weather of ['晴','雨','雪'])for(const troop of map(G.TROOPS))for(const to of ['kiyosu','inuyama','okazaki'])for(const formation of map(G.FORMATIONS)){s.weather=weather;const p=G.preview(s,opening({leader:id,deputy:null,troop,formation,to}));assert.ok(p.ok);let {officer,...factors}=p.effects[0];assert.equal(officer,id);signature.push(Object.values(factors));}signatures.add(JSON.stringify(signature));}
 assert.equal(signatures.size,48);
 const che=G.preview(s,opening()),exp=G.preview(s,opening({deputy:null}));assert.ok(che.costFood<exp.costFood);assert.ok(che.siegePower>exp.siegePower);
 const p1=G.preview(s,opening({leader:'nobunaga',deputy:null,troop:'gun'})),p2=G.preview(s,opening({leader:'nobunaga',deputy:null,troop:'foot'}));assert.ok(p1.effects[0].field>p2.effects[0].field);
 const q=G.preview(s,opening({leader:'tokichiro',deputy:'mei'}));assert.ok(che.effects[0].field>q.effects[1].field);
});
test('weather, terrain, formations, types, wall and route independently alter projections',()=>{
 const s=G.newGame(), d=G.preview(s,opening());s.weather='雨';assert.ok(G.preview(s,opening()).attackPower<d.attackPower);
 s.weather='雪';assert.ok(G.preview(s,opening()).costFood>d.costFood);s.weather='晴';s.castles.kiyosu.wall+=20;const w=G.preview(s,opening());assert.equal(w.defensePower,d.defensePower);assert.ok(w.wallPower>d.wallPower);
 assert.equal(new Set(map(G.TROOPS).map(troop=>G.preview(s,opening({troop})).attackPower)).size,5);
 assert.equal(new Set(map(G.FORMATIONS).map(formation=>G.preview(s,opening({formation})).siegePower)).size,3);
 assert.ok(G.preview(s,opening({to:'inuyama'})).costFood!==G.preview(s,opening({to:'kiyosu'})).costFood);
});
test('hard raises opponent preparedness, expedition AP and supply depth, not hero stats or own start',()=>{
 const s=G.newGame(),h=G.newGame({difficulty:'hard'});assert.deepEqual(s.castles.komaki,h.castles.komaki);assert.deepEqual(s.officers.mei,h.officers.mei);assert.ok(h.castles.kiyosu.troops>s.castles.kiyosu.troops);assert.equal(G.preview(s,opening()).costAP,1);assert.equal(G.preview(h,opening()).costAP,2);let t=G.apply(h,opening());assert.equal(t.ap,1);
 rejected(t,opening());const near=G.preview(h,opening()).costFood;h.castles.odani.owner='mei';assert.ok(G.preview(h,opening()).costFood>near);
});
test('governance changes both pools and future tax/yield and rejects capped, poor or exhausted orders',()=>{
 const s=G.newGame();const order=(castle,policy,officer)=>({type:'govern',castle,policy,officer});
 const a=G.apply(s,order('komaki','market','mei'));assert.ok(G.economy(a).gold>G.economy(s).gold);assert.equal(a.gold,330-65+19);const b=G.apply(a,order('komaki','recruit'));assert.ok(b.castles.komaki.troops>a.castles.komaki.troops&&b.castles.komaki.order<a.castles.komaki.order);const c=G.apply(b,order('komaki','farm'));assert.equal(c.ap,0);rejected(c,order('komaki','fortify'));assert.ok(G.economy(c).produced>G.economy(s).produced);
 let tiny=G.newGame();tiny.gold=0;rejected(tiny,order('komaki','farm'));tiny.gold=333;tiny.castles.komaki.farm=10;rejected(tiny,order('komaki','farm'));rejected(tiny,order('kiyosu','recruit'));tiny.castles.komaki.order=19;rejected(tiny,order('komaki','recruit'));
});
test('allied transfers cost grain and conserve the force; no teleport or arbitrary strength',()=>{
 const s=G.apply(G.newGame(),opening());const a={type:'transfer',from:'kiyosu',to:'komaki',men:120};const n=G.apply(s,a);assert.equal(n.food,s.food-6);assert.equal(n.castles.komaki.troops-s.castles.komaki.troops,120);assert.equal(n.castles.kiyosu.troops-s.castles.kiyosu.troops,-120);for(const v of [{to:'odani'},{men:1.3},{men:1e7},{men:0}])rejected(s,{...a,...v});
});
test('a paid bilateral treaty forbids attacks, expires on the named date, and allied trade has real income',()=>{
 let s=G.newGame();const tr={type:'diplomacy',kind:'truce',faction:'oda'},all={...tr,kind:'alliance'};rejected(s,all);s=G.apply(s,tr);rejected(s,opening());rejected(s,tr);const exp=s.treaties.oda.until;
 while(s.turn<=exp)s=next(s);assert.equal(s.treaties.oda,undefined);assert.ok(G.preview(s,opening()).ok);
 const a=G.apply(G.newGame(),{type:'diplomacy',kind:'alliance',faction:'azai'});assert.equal(G.economy(a).trade,18);
});
test('eight events have two functional outcomes; consumed choices are not claimed twice, insolvent events remain solvable',()=>{
 for(const ev of Object.values(G.EVENTS)){const s=G.newGame();s.event=structuredClone(ev);s.treaties.azai={kind:'alliance',until:s.turn+2};rejected(s,{type:'end'});const [a,b]=ev.choices.map(c=>G.apply(s,{type:'event',choice:c.id}));const snapshot=t=>JSON.stringify([t.castles,t.treaties,t.ferryUntil,t.gold,t.food]);assert.notEqual(snapshot(a),snapshot(b),ev.id);assert.equal(a.event,null);rejected(a,{type:'event',choice:ev.choices[0].id});s.food=0;s.gold=0;assert.ok(ev.choices.some(x=>G.preview(s,{type:'event',choice:x.id}).ok));}
});
test('month-end computes resolution, AI management, seasons, weather and supplies; identical seed replay is stable',()=>{
 const path=()=>{let s=G.newGame({seed:77});const months=[];for(let i=0;i<18;i++){s=next(s);assert.equal(G.validate(s),true);months.push(G.calendar(s))}return [s,months]};const [a,months]=path();assert.deepEqual(path()[0],a);assert.ok(new Set(months.map(x=>x.season)).size===4);assert.ok(new Set(months.map(x=>x.weather)).size>=2);assert.ok(a.log.some(x=>x.kind==='world')&&a.log.some(x=>x.kind==='battle'));
 const poor=G.newGame();poor.food=0;poor.castles.komaki.troops=6000;assert.ok(G.economy(poor).food<0);const n=next(poor);assert.equal(n.food,0);assert.ok(n.castles.komaki.troops<poor.castles.komaki.troops&&n.castles.komaki.order<poor.castles.komaki.order);
});
test('round-trip and pruning reject fake hero fields, invalid chooser, malformed data and injection',()=>{
 const s=G.apply(G.newGame(),opening()),json=G.exportSave(s);assert.deepEqual(G.importSave(json),s);assert.throws(()=>G.importSave('no'));assert.throws(()=>G.importSave(' '.repeat(1000001)));
 for(const change of [t=>t.officers.mei.stats={lead:90},t=>t.castles.komaki.owner='outside',t=>t.gold=2.5,t=>t.log[0].title='<img>',t=>t.officers.mei.owner='oda',t=>t.reports[0].attackerLost=-1,t=>t.status='won',t=>t.milestones=['mandate'],t=>t.event={id:'merchant',title:'fake',text:'',choices:[]}]){let t=JSON.parse(json);change(t);assert.throws(()=>G.importSave(JSON.stringify(t)));}assert.deepEqual(G.exportSave(s),json);
});
test('canonical expansion manifest is exact; each new officer is individually actionable, not a visual-only card',()=>{
 const ids=readFileSync(new URL('./docs/ROSTER_EXPANSION.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(line=>line.split('\t'));
 const openingRoster=G.newGame();const values=new Set();
 assert.equal(ids.length,36);assert.deepEqual(map(G.OFFICERS).slice(12),ids.map(x=>x[1]));
 for(const [f,id,name] of ids){
  const o=G.OFFICERS[id];assert.equal(o.name,name);assert.equal(o.faction,f);assert.equal(G.CASTLES[o.home].owner,f);
  assert.equal(o.apt[o.primary],G.CAPS.apt);assert.equal(Object.values(o.apt).filter(x=>x==='S').length,1);assert.ok(o.level<=G.CAPS.level&&o.mastery<=G.CAPS.mastery&&o.skillLevel<=G.CAPS.skillLevel&&o.bio.length>20);
  const signature=JSON.stringify(o.stats);assert.ok(!values.has(signature));values.add(signature);
  assert.equal(openingRoster.officers[id].owner,f);
  if(f===G.HERO)assert.ok(G.availableOfficers(openingRoster).includes(id));else {
   rejected(openingRoster,opening({leader:id,deputy:null}));
   // Capture the actual named home on its real road. This isolated fixture boosts the starting army,
   // not the officer ownership, to exercise the legitimate capture -> conversion -> selectable chain.
   const s=G.newGame(),origin=G.neighbors(o.home)[0];s.castles[origin].owner=G.HERO;s.castles[origin].troops=1800;s.castles[o.home].troops=200;
   const g=G.apply(s,opening({from:origin,to:o.home,men:1500}));assert.equal(g.castles[o.home].owner,G.HERO);assert.equal(g.officers[id].owner,G.HERO);assert.ok(g.officers[id].used);
   const t=next(g);assert.ok(G.availableOfficers(t).includes(id));assert.ok(g.reports[0].lines.some(x=>x.includes(name)));
   const n=G.apply(t,{type:'govern',castle:'komaki',officer:id,policy:'farm'});assert.ok(n.officers[id].used&&n.log[0].text.includes(name));assert.equal(n.castles.komaki.farm,t.castles.komaki.farm+1);
  }
 }
 assert.equal(values.size,36);
 const governance={type:'govern',castle:'komaki',policy:'farm'};for(const id of ['takenaka','kuroda','hachisuka','maeda']){const u=G.apply(openingRoster,{...governance,officer:id});assert.ok(u.officers[id].used);assert.ok(u.food>openingRoster.food);}
 // All-six opening cannot bypass the three original command slots.
 let s=openingRoster;for(const officer of G.availableOfficers(s).slice(0,3))s=G.apply(s,{...governance,officer});assert.equal(s.ap,0);rejected(s,{...governance,officer:'hachisuka'});
});
test('natural 48-person campaign: all factions, alignments, terminal paths and opponent-supported attack actuals',()=>{
 const win=play(1560,'standard','expansion',20);assert.equal(win.final.status,'won');assert.equal(G.lands(win.final).length,12);assert.equal(G.availableOfficers(win.final).length,48);assert.deepEqual(G.importSave(G.exportSave(win.final)),win.final);
 const loss=play(1560,'hard','reckless',20);assert.equal(loss.final.status,'lost');
 for(const castle of Object.values(win.final.castles))assert.equal(castle.owner,G.HERO);
 const foes=loss.final.reports.filter(x=>x.role==='defend').flatMap(x=>x.lines.filter(l=>l.startsWith('戰法｜')));
 assert.ok(foes.some(line=>map(G.OFFICERS).slice(12).some(id=>line.includes(G.OFFICERS[id].name))),'the AI did not demonstrably field a new officer');
});
test('legacy exact 12-person preview saves upgrade to 48 and retain territory and unavailable new captures',()=>{
 const expanded=G.apply(G.newGame(),opening()),legacy=structuredClone(expanded);
 const newcomers=map(G.OFFICERS).slice(12);
 for(const id of newcomers)delete legacy.officers[id];
 const upgraded=G.importSave(JSON.stringify(legacy));assert.equal(map(upgraded.officers).length,48);
 assert.equal(upgraded.officers.niwa.owner,G.HERO);assert.equal(upgraded.officers.niwa.used,true);
 assert.equal(upgraded.officers.takigawa.owner,'oda');assert.notEqual(upgraded.officers.takigawa.used,true);
 assert.equal(upgraded.ap,expanded.ap);assert.deepEqual(upgraded.castles,expanded.castles);assert.deepEqual(upgraded.reports,expanded.reports);
 const damaged=structuredClone(legacy);delete damaged.officers.mei;assert.throws(()=>G.importSave(JSON.stringify(damaged)));
 damaged.officers.mei={owner:G.HERO,used:false};damaged.officers.takigawa={owner:'oda',used:false};assert.throws(()=>G.importSave(JSON.stringify(damaged)));
});
