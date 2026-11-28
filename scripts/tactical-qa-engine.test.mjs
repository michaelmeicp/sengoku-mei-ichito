import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../battlefield-engine.js';
import {passive,solve,replay} from './tactical-qa-policy.mjs';
const seed=1560;
const act=(s,a)=>B.apply(s,a);
const by=(s,id)=>s.units.find(u=>u.id===id);
const state=()=>B.newBattle({seed,difficulty:'standard'});
const illegal=(s,a)=>{const old=JSON.stringify(s),p=B.preview(s,a); assert.equal(p.ok,false,JSON.stringify(a));assert.ok(p.reason);assert.throws(()=>act(s,a));assert.equal(JSON.stringify(s),old,'rejection changes state')};
test('board opening contains distinct in-play troop types, walkable & non-walkable geography, targets and healthy melee hero',()=>{
 const s=state();assert.equal(s.status,'playing');assert.ok(B.BOARD.width>=7&&B.BOARD.height>=5);assert.ok(by(s,'mei').hp>0&&by(s,'mei').side==='player');assert.ok(s.gate.hp>0);
 assert.ok(s.units.filter(u=>u.side==='player').length>=2);assert.ok(new Set(s.units.filter(u=>u.side==='player').map(u=>u.kind)).size>=2);
 const terrain=new Set(),to=(x,y)=>{const r=B.terrainAt(x,y);return typeof r==='string'?r:r?.id??r?.kind};
 for(let x=0;x<B.BOARD.width;x++)for(let y=0;y<B.BOARD.height;y++)terrain.add(to(x,y));
 assert.ok(terrain.size>=3);assert.ok([...terrain].every(t=>typeof t==='string'));
});
test('invalid manual orders fail atomically; provisional preview is pure',()=>{
 const s=state(),p=B.options(s,'mei'),old=JSON.stringify(s);assert.ok(p.move.length);
 for(const a of [{type:'invalid'},{type:'move',id:'mei',x:-1,y:9},{type:'move',id:'mei',x:s.gate.x,y:s.gate.y},{type:'attack',id:'mei',target:'bows'},{type:'attack',id:'mei',target:'warden'},{type:'move',id:'raiders',x:0,y:0},{type:'guard',id:'nonexistent'}])illegal(s,a);
 const [to]=p.move,move={type:'move',id:'mei',x:to.x,y:to.y};assert.ok(B.preview(s,move).ok);assert.equal(JSON.stringify(s),old);const moved=act(s,move);assert.equal(by(moved,'mei').x,to.x);assert.equal(by(moved,'mei').y,to.y);assert.deepEqual(s,state());assert.ok(by(moved,'mei').moves>by(s,'mei').moves);
});
test('one deliberate move changes legal attacks before damage and enemies truly take turns',()=>{
 const s=state(),v=solve(s,{width:64});let before=s,found=false,ai=false;
 for(const a of v.orders){
  const next=act(before,a);
  if(a.type==='move'){
   const t0=B.options(before,a.id)?.attack??[],t1=B.options(next,a.id)?.attack??[];
   for(const o of t1){if(t0.some(x=>x.target===o.target))continue;const cmd={type:'attack',id:a.id,target:o.target};const p=B.preview(next,cmd);assert.ok(p.ok&&p.maxDamage>0);illegal(before,cmd);
    const hit=act(next,cmd);assert.ok(o.target==='gate'?hit.gate.hp<next.gate.hp:(by(hit,o.target).hp<by(next,o.target).hp||by(hit,o.target).morale<by(next,o.target).morale));found=true;break;}
  }
  if(a.type==='end'&&before.units.some(u=>u.side==='enemy'&&next.units.some(n=>n.id===u.id&&(n.x!==u.x||n.y!==u.y))))ai=true;
  before=next;
 }
 assert.ok(found,'no choice produced real change');assert.ok(ai,'no NPC movement on round resolution');
});
test('same opening seed, different real orders -> real opposite outcomes; deterministic replay and fresh rematch',()=>{
 for(const seed of [1560]){const s=B.newBattle({seed}),v=solve(s,{width:64}),l=passive(s);assert.equal(v.state.status,'won');assert.equal(l.state.status,'lost');assert.notDeepEqual(v.state,l.state);
 assert.deepEqual(replay(s,v.orders),v.state);assert.deepEqual(replay(s,l.orders),l.state);assert.equal(s.status,'playing');assert.deepEqual(s,B.newBattle({seed}));}
});
test('otherwise identical shot from high ground gains range, while woods improve the defender’s actual survivability',()=>{
 const s=state(),copy=structuredClone(s);const bow=by(copy,'bows'),t=by(copy,'rangers');
 // Geometry fixture only (not a reported playable campaign): same line, seed, full health, no allies in range.
 Object.assign(bow,{x:2,y:0});Object.assign(t,{x:5,y:1});const a={type:'attack',id:'bows',target:'rangers'},hill=B.preview(copy,a);assert.ok(hill.ok);assert.equal(hill.range,4);
 const flat=structuredClone(copy);Object.assign(by(flat,'bows'),{x:2,y:2});illegal(flat,a);
 const forest=structuredClone(s),plain=structuredClone(s);
 for(const [v,y] of [[forest,0],[plain,1]]){Object.assign(by(v,'bows'),{x:0,y});Object.assign(by(v,'rangers'),{x:1,y});Object.assign(by(v,'mei'),{x:7,y:5});}
 const fp=B.preview(forest,a),pp=B.preview(plain,a);assert.ok(fp.ok&&pp.ok);assert.ok(fp.cover>pp.cover);assert.ok(by(act(forest,a),'rangers').hp>by(act(plain,a),'rangers').hp);
});
