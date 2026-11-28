import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HERO,CAPS,STAT_LABELS,FACTIONS,CASTLES,ROADS,TROOPS,FORMATIONS,POLICIES,OFFICERS,EVENTS} from '../data.js';
test('hero data checked against declared caps, not just one maximum literal',()=>{
 const h=OFFICERS[HERO];assert.equal(h.name,'梅一刀');assert.equal(h.faction,HERO);assert.equal(h.skill.name,'一刀定陣');assert.deepEqual(Object.keys(h.stats).sort(),Object.keys(STAT_LABELS).sort());assert.equal(Object.keys(h.stats).length,5);
 assert.deepEqual(Object.keys(h.apt).sort(),Object.keys(TROOPS).sort());assert.ok(Object.values(h.stats).every(x=>x===100&&x===CAPS.stat));assert.ok(Object.values(h.apt).every(x=>x==='S'&&x===CAPS.apt));
 for(const k of ['level','mastery','skillLevel'])assert.equal(h[k],CAPS[k]);assert.ok(Object.isFrozen(h)&&Object.isFrozen(h.stats)&&Object.isFrozen(h.apt));
});
test('roster, faction and war map data consistent, every castle reachable',()=>{
 assert.ok(Object.keys(CASTLES).length>=12);assert.ok(Object.keys(OFFICERS).length>=12);assert.ok(Object.keys(FACTIONS).length>=6);
 assert.ok(Object.values(OFFICERS).every(o=>FACTIONS[o.faction]&&CASTLES[o.home]&&o.bio&&o.skill?.name));assert.ok(Object.values(CASTLES).every(c=>FACTIONS[c.owner]&&c.garrison>0));
 assert.equal(new Set(Object.values(OFFICERS).map(o=>o.name)).size,Object.keys(OFFICERS).length);
 const visited=new Set([OFFICERS[HERO].home]);for(let i=0;i<Object.keys(CASTLES).length;i++)for(const [a,b] of ROADS){assert.notEqual(a,b);assert.ok(CASTLES[a]&&CASTLES[b]);if(visited.has(a)||visited.has(b)){visited.add(a);visited.add(b)}}
 assert.deepEqual(visited,new Set(Object.keys(CASTLES)));assert.equal(Object.values(CASTLES).filter(c=>c.owner===HERO).length,1);
 assert.ok(new Set(Object.values(CASTLES).map(c=>c.terrain)).size>=3);assert.ok(new Set(Object.values(FACTIONS).map(c=>c.style)).size>=5);
});
test('minimum distinct mechanics catalog, terrain tradeoffs and event options',()=>{
 assert.ok(Object.keys(TROOPS).length>=5);assert.ok(Object.keys(FORMATIONS).length>=3);assert.ok(Object.keys(POLICIES).length>=4);
 assert.ok(Object.values(TROOPS).every(t=>Object.keys(t.terrain).length>=3));assert.ok(TROOPS.horse.terrain.plain>TROOPS.horse.terrain.mountain);assert.ok(TROOPS.siege.siege>TROOPS.horse.siege);assert.ok(TROOPS.foot.supply<TROOPS.siege.supply);
 assert.ok(new Set(Object.values(OFFICERS).map(h=>h.skill.name)).size>=10);assert.ok(Object.keys(EVENTS).length>=6);for(const e of Object.values(EVENTS)){assert.ok(e.choices.length>=2);assert.equal(new Set(e.choices.map(c=>c.id)).size,e.choices.length)}
});
