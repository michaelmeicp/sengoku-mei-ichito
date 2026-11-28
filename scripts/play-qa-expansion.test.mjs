import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as E from '../engine.js';
import {choose} from './play-qa-campaign.mjs';
const get=name=>readFileSync(new URL('../'+name,import.meta.url)),names=Object.keys(E.OFFICERS);
const additions=get('docs/ROSTER_EXPANSION.tsv').toString().trim().split(/\r?\n/).map(l=>l.split('\t'));
test('48 distinct officers; all agreed ids, names & factions exist; each distinct image content and numeric kit',()=>{
 assert.equal(additions.length,36);assert.ok(names.length>=48);assert.equal(new Set(Object.values(E.OFFICERS).map(o=>o.name)).size,names.length);
 for(const [f,id,n] of additions){assert.equal(E.OFFICERS[id]?.name,n,id);assert.equal(E.OFFICERS[id].faction,f,id)}
 const hashes=new Set();
 for(const id of names){const o=E.OFFICERS[id];const file=get('assets/portraits/'+id+'.webp');assert.equal(file.toString('ascii',8,12),'WEBP');assert.ok(file.length>5000);hashes.add(createHash('sha256').update(file).digest('hex'));
 assert.ok(o.bio?.length>=6&&o.skill?.name&&o.skill?.description&&E.FACTIONS[o.faction]&&E.CASTLES[o.home]);assert.equal(Object.keys(o.stats).length,5);assert.ok(Object.values(o.stats).every(x=>Number.isInteger(x)&&x>0&&x<=100));assert.equal(Object.keys(o.apt).length,5);assert.ok(Object.values(o.apt).every(x=>['S','A','B','C','D'].includes(x)));
 }assert.equal(hashes.size,names.length);
});
test('each of 48 can take official govern action during an unedited natural campaign, after accession where needed',()=>{
 assert.ok(names.length>=48);
 const found=new Map();
 for(const seed of [1560,601,1,2,3,4,5,6,111,77]){
  if(found.size===names.length)break;let s=E.newGame({seed}),steps=0;
  while(steps++<280&&s.turn<60&&s.status!=='lost'){
   const castle=E.lands(s).find(i=>s.castles[i].farm<10)||E.lands(s)[0];
   for(const id of E.availableOfficers(s))if(!found.has(id)){let a;for(const p of ['farm','market','fortify','patrol','recruit']){const candidate={type:'govern',castle,policy:p,officer:id};if(E.preview(s,candidate).ok){a=candidate;break}}
    if(!a)continue;const branch=E.apply(s,a);assert.equal(branch.officers[id].used,true,id);assert.match(branch.log[0].text,new RegExp(E.OFFICERS[id].name));assert.equal(branch.ap,s.ap-1);assert.notDeepEqual(branch.castles[castle],s.castles[castle],id);found.set(id,{seed,turn:s.turn,castle,policy:a.policy});
   }
   if(found.size===names.length)break;
   let a=s.status==='won'?{type:'continue'}:s.status==='free'?(s.event?{type:'event',choice:s.event.choices.find(x=>E.preview(s,{type:'event',choice:x.id}).ok).id}:s.ap&&E.lands(s).length<Object.keys(E.CASTLES).length?choose({...s,status:'playing'}):{type:'end'}):choose(s);
   if(!a)break;s=E.apply(s,a);
  }
 }
 assert.equal(found.size,names.length,'Never had a valid govern action for: '+names.filter(n=>!found.has(n)).join(','));console.log('48 officers used: '+[...found].map(([id,q])=>id+'@'+q.seed+':'+q.turn).join(' '));
});
test('authentic 12-person save migrates without discarding prior holdings, hero duty, treasury, report or current month',()=>{
 const raw=get('scripts/play-qa-legacy-fixture.json').toString(),old=JSON.parse(raw);assert.equal(Object.keys(old.officers).length,12);const up=E.importSave(raw);assert.ok(Object.keys(up.officers).length>=48);
 for(const prop of ['gold','food','seed','turn','ap','log','reports','status','weather'])assert.deepEqual(up[prop],old[prop],prop);
 for(const [k,v] of Object.entries(old.castles))for(const [f,x] of Object.entries(v))assert.deepEqual(up.castles[k][f],x,'legacy castle '+k+'.'+f);
 for(const [k,v] of Object.entries(old.officers))assert.deepEqual(up.officers[k],v,k);
 assert.deepEqual(E.importSave(E.exportSave(up)),up);
});
test('newly added starters can both actually command, apply two named tactics and leave a recorded battle result',()=>{
 const s=E.newGame({seed:1560}),a={type:'attack',from:'komaki',to:'inuyama',leader:'takenaka',deputy:'kuroda',troop:'bow',formation:'wing',men:820};
 assert.ok(E.preview(s,a).ok,E.preview(s,a).reason);const u=E.apply(s,a),lines=u.reports[0].lines.join('\n');assert.ok(u.officers.takenaka.used&&u.officers.kuroda.used);
 for(const id of [a.leader,a.deputy]){const o=E.OFFICERS[id];assert.ok(lines.includes(o.name)&&lines.includes(o.skill.name),'missing new tactic '+id)}assert.ok(lines.includes('野戰'));
 const alt=E.preview(s,{...a,deputy:undefined}),pair=E.preview(s,a);assert.ok(alt.attackPower!==pair.attackPower||alt.siegePower!==pair.siegePower||alt.costFood!==pair.costFood,'two named leaders had no battle effect');
});
test('alternative strategy: paying Oda for peace, three months of economic buildup, then strategic expansion can also win',()=>{
 for(const seed of [1560,1,2,3]){let s=E.newGame({seed}),steps=0,earlyAttacks=0,agreement=false;
 while(s.status==='playing'&&s.turn<60&&steps++<240){let a;if(s.event)a=choose(s);else if(s.turn<=3&&s.ap){
 const k=(s.turn===1?['truce','market','farm']:['recruit','farm','fortify'])[3-s.ap];
 a=k==='truce'?{type:'diplomacy',faction:'oda',kind:'truce'}:{type:'govern',policy:k,castle:'komaki'};
 if(!E.preview(s,a).ok)a={type:'end'};
 }else a=choose(s);
 if(s.turn<=3&&a.type==='attack')earlyAttacks++;if(a.type==='diplomacy')agreement=true;s=E.apply(s,a)}
 assert.equal(earlyAttacks,0);assert.ok(agreement);assert.equal(s.status,'won');
 }
});
