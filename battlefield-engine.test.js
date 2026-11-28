import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from './battlefield-engine.js';
import * as C from './engine.js';
const find=(s,id)=>s.units.find(u=>u.id===id);
const m=(id,x,y)=>({type:'move',id,x,y}),a=(id,target)=>({type:'attack',id,target}),g=id=>({type:'guard',id}),end={type:'end'};
const hard=(seed=1560)=>B.newBattle({seed,difficulty:'hard'});
const reject=(s,action,reason)=>{const old=structuredClone(s),p=B.preview(s,action);assert.equal(p.ok,false);if(reason)assert.match(p.reason,reason);assert.throws(()=>B.apply(s,action));assert.deepEqual(s,old)};
const order=([id,x,y])=>y===undefined?(x===undefined?g(id):a(id,x)):m(id,x,y);
const step=(s,list)=>list.map(order).reduce((state,v)=>{
 assert.equal(B.preview(state,v).ok,true,JSON.stringify(v)+' rejected: '+B.preview(state,v).reason);
 return B.apply(state,v);
},s);
const north=[
 [['bows',2,1],['bows','rangers'],['mei',4,2],['mei','spears'],['horse',3,4],['horse','raiders']],
 [['bows',3,2],['bows','rangers'],['mei',4,1],['mei','rangers'],['horse','raiders']],
 [['bows',2,1],['bows','raiders'],['mei',5,2],['mei','gate'],['horse',4,4],['horse']],
 [['bows',4,2],['bows','spears'],['mei','gate'],['horse',5,3],['horse']],
 [['bows','spears'],['mei','gate'],['horse']],
 [['bows',5,1],['bows'],['mei','gate'],['horse']],
 [['bows','warden'],['horse',5,2],['horse','warden']],
 [['bows','warden'],['horse','warden']],
];
test('playable opening, eight-by-six, three real types, four opponents and no mutation of campaign',()=>{
 const outer=C.newGame(),before=JSON.stringify(outer),s=B.newBattle();assert.deepEqual(s,B.newBattle());
 assert.equal(B.BOARD.width,8);assert.equal(B.BOARD.height,6);assert.ok(B.BOARD.rows.every(row=>row.length===8));assert.equal(B.terrainAt(7,2).id,'keep');
 assert.deepEqual(s.units.filter(u=>u.side==='player').map(u=>u.kind).sort(),['archer','cavalry','infantry']);assert.equal(s.units.filter(u=>u.side==='enemy').length,4);
 assert.equal(find(s,'mei').name,'梅一刀');for(const cap of Object.values(C.OFFICERS.mei.stats))assert.equal(cap,100);
 B.apply(s,end);assert.equal(JSON.stringify(outer),before);
 assert.throws(()=>B.newBattle({difficulty:'easy'}));assert.throws(()=>B.newBattle({seed:-1}));assert.throws(()=>B.newBattle({seed:4294967296}));
 assert.equal(find(s,'mei').maxHp,find(hard(),'mei').maxHp);assert.ok(find(hard(),'spears').maxHp>find(s,'spears').maxHp);assert.ok(hard().gate.hp>s.gate.hp);
});
test('movement legalizes an actual route, refuses wall, water, occupied, remote and spent actions atomically',()=>{
 const s=B.newBattle();
 reject(s,m('mei',1,1),/已有/);reject(s,m('mei',3,1),/渡口/);reject(s,m('mei',6,2),/不可通行/);reject(s,m('mei',6,1),/不可通行/);reject(s,m('mei',-1,2),/棋盤/);reject(s,m('mei',7,2),/可達/);reject(s,m('spears',4,2),/己方/);reject(s,m('mei',1.2,2),/棋盤/);reject(s,m('mei',1,'2'),/棋盤/);
 const r=B.preview(s,m('mei',4,2));assert.ok(r.ok);assert.equal(r.cost,3);assert.deepEqual(r.path,[{x:2,y:2},{x:3,y:2},{x:4,y:2}]);
 const n=B.apply(s,m('mei',4,2));assert.equal(find(n,'mei').x,4);assert.equal(n.events[0].type,'move');assert.deepEqual(n.events[0].path,r.path);assert.equal(find(s,'mei').x,1);assert.equal(n.rng,s.rng);
 reject(n,m('mei',3,2),/已移動/);
 const t=B.apply(n,a('mei','spears'));reject(t,g('mei'),/已在/);reject(t,a('mei','spears'),/已在/);assert.ok(find(t,'spears').hp<find(n,'spears').hp);
});
test('terrain movement, directional shoot range, high ground and a wall obstruct an archer',()=>{
 const s=B.newBattle();const f=B.preview(s,m('horse',1,3));assert.equal(f.cost,3);assert.equal(B.preview(s,m('horse',2,4)).cost,1);
 reject(s,a('bows','warden'),/射程/);
 const x=B.apply(s,m('bows',2,1));const r=B.preview(x,a('bows','rangers'));assert.equal(r.range,3);assert.equal(r.distance,3);assert.ok(r.ok);
 const y=structuredClone(x);Object.assign(find(y,'bows'),{x:5,y:1});Object.assign(find(y,'rangers'),{x:7,y:1});reject(y,a('bows','rangers'),/射線/);
 Object.assign(find(y,'bows'),{x:5,y:2});Object.assign(find(y,'rangers'),{x:7,y:2});reject(y,a('bows','rangers'),/射線/);
 y.gate.hp=0;assert.ok(B.preview(y,a('bows','rangers')).ok);
 const z=structuredClone(s);Object.assign(find(z,'bows'),{x:2,y:0});Object.assign(find(z,'rangers'),{x:5,y:1});const h=B.preview(z,a('bows','rangers'));assert.equal(h.range,4);assert.ok(h.ok);
});
test('cover, fortification and charge change real damage, not only the label',()=>{
 const seed=B.newBattle();Object.assign(find(seed,'horse'),{x:2,y:2});Object.assign(find(seed,'raiders'),{x:4,y:3});
 const x=B.apply(seed,m('horse',4,2)),co=B.preview(x,a('horse','raiders'));assert.ok(co.ok&&co.charge);
 const s=structuredClone(x);find(s,'horse').moves=0;
 const no=B.preview(s,a('horse','raiders'));assert.equal(no.minDamage,co.minDamage-8);
 const first=B.apply(x,a('horse','raiders')),second=B.apply(s,a('horse','raiders'));assert.equal(find(second,'raiders').hp-find(first,'raiders').hp,8);assert.equal(first.rng,second.rng);
 find(s,'raiders').guard=true;assert.ok(B.preview(s,a('horse','raiders')).maxDamage<no.minDamage);
 const c=B.newBattle();Object.assign(find(c,'bows'),{x:2,y:2});Object.assign(find(c,'spears'),{x:2,y:1});const plain=B.preview(c,a('bows','spears'));
 Object.assign(find(c,'spears'),{x:3,y:2});const bridge=B.preview(c,a('bows','spears'));
 assert.equal(plain.cover,9);assert.equal(bridge.cover,0);assert.ok(bridge.damage>plain.damage);
});
test('guard takes the unit action, restores resolve and protects one enemy phase; actions reset',()=>{
 const s=B.newBattle();find(s,'horse').morale=70;const t=B.apply(s,g('horse'));assert.equal(find(t,'horse').morale,76);assert.equal(find(t,'horse').guard,true);assert.equal(find(t,'horse').acted,true);reject(t,m('horse',2,4),/已在/);
 const n=B.apply(t,end);assert.equal(n.round,2);assert.equal(find(n,'horse').guard,false);assert.equal(find(n,'horse').acted,false);
 assert.ok(n.events.some(e=>e.side==='enemy'&&e.type==='move'));assert.ok(n.events.some(e=>e.side==='enemy'&&e.type==='attack'));
});
test('gate has its own integrity, breach changes pathing and emits the exact causal event',()=>{
 const s=B.newBattle();Object.assign(find(s,'mei'),{x:5,y:2});Object.assign(find(s,'spears'),{x:4,y:3});s.gate.hp=1;
 reject(s,m('mei',6,2),/不可通行/);const p=B.preview(s,a('mei','gate'));assert.equal(p.target,'gate');assert.equal(p.x,6);assert.equal(p.y,2);
 const t=B.apply(s,a('mei','gate'));assert.equal(s.gate.hp,1);assert.equal(t.gate.hp,0);assert.deepEqual(t.events.map(x=>x.type),['attack','breach']);
 // A different ready group may cross immediately; the attacker has spent its own action.
 Object.assign(find(t,'horse'),{x:5,y:3});Object.assign(find(t,'mei'),{x:4,y:2});
 assert.ok(B.options(t,'horse').move.some(x=>x.x===6&&x.y===2));reject(t,a('horse','gate'),/已毀/);
});
test('the same seed with genuine supported attack wins, while passive orders lose; replays are equal',()=>{
 function attackPath(){
  let s=B.newBattle();for(const row of north){s=step(s,row);if(s.status==='playing')s=B.apply(s,end);}
  return s;
 }
 const win=attackPath();assert.equal(win.status,'won');assert.equal(win.round,8);assert.equal(win.gate.hp,0);assert.deepEqual(attackPath(),win);assert.ok(win.log.some(x=>x.kind==='attack'&&x.side==='enemy'));assert.ok(win.log.some(x=>x.kind==='breach'));reject(win,end,/已結束/);
 let pass=B.newBattle();while(pass.status==='playing')pass=B.apply(pass,end);
 assert.equal(pass.status,'lost');assert.equal(pass.round,5);assert.equal(pass.gate.hp,52);assert.ok(!pass.units.some(u=>u.side==='player'&&B.isActive(u)));
 assert.deepEqual(B.newBattle({seed:pass.seed,difficulty:pass.difficulty}),B.newBattle());
});
test('keep control waits for actual counterattack; holding is possible through an intact gate',()=>{
 const s=B.newBattle();
 Object.assign(find(s,'horse'),{x:7,y:2});Object.assign(find(s,'warden'),{x:7,y:3,hp:62});
 const guarded=B.apply(s,g('horse'));assert.equal(guarded.status,'playing');
 const t=B.apply(guarded,end);assert.equal(t.status,'won');assert.equal(t.objective.hold,1);assert.equal(t.gate.hp,52);assert.ok(t.events.some(e=>e.side==='enemy'&&e.target==='horse'));assert.ok(t.units.some(u=>u.side==='enemy'&&B.isActive(u)));
 const y=structuredClone(s);find(y,'horse').hp=1;const n=B.apply(y,end);assert.equal(n.status,'playing');assert.equal(n.objective.hold,0);assert.equal(find(n,'horse').hp,0);
});
test('a real timer defeat stops future actions even with both teams present',()=>{
 const s=B.newBattle();s.round=s.objective.maxRounds;
 const n=B.apply(s,end);assert.equal(n.status,'lost');assert.match(n.log[0].text,/限期/);assert.ok(n.units.some(u=>u.side==='player'&&B.isActive(u)));reject(n,g('mei'),/已結束/);
});
