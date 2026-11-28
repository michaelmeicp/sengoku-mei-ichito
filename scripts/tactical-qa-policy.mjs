/* QA search only: generate natural replayable input sequences, never write browser state. */
import * as B from '../battlefield-engine.js';
const act=(s,a)=>B.apply(s,a);
const team=(s,side)=>s.units.filter(u=>u.side===side&&u.hp>0&&u.morale>0);
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const area=(u,s)=>Math.min(...team(s,'enemy').map(t=>dist(t,u)),dist(u,s.gate)+1);
function score(s,p){
 if(s.status==='won')return 1e6-p*.1;if(s.status==='lost')return -1e6+p*.1;
 const a=team(s,'player'),b=team(s,'enemy'),c=s.objective;
 const near=Math.min(...a.map(u=>dist(u,c)));
 return 100*a.length-150*b.length+(a.reduce((n,u)=>n+u.hp+u.morale*.2,0))*.8-(b.reduce((n,u)=>n+u.hp+u.morale*.2,0))*.85+27*(c.hold||0)-s.gate.hp*.63-(s.gate.hp<=0?near*10:near*2)-a.reduce((n,u)=>n+area(u,s),0)*1.25+(p-s.round)*.01;
}
const hash=s=>JSON.stringify([s.round,s.rng,s.status,s.gate.hp,s.objective.hold,s.units.map(u=>[u.id,u.x,u.y,u.hp,u.morale,u.moves,u.acted,u.guard])]);
function stepOptions(s){
 const out=[];
 for(const u of team(s,'player')){
  const o=B.options(s,u.id);if(!o)continue;
  for(const {x,y} of o.move??[])out.push({type:'move',id:u.id,x,y});
  for(const {target} of o.attack??[])out.push({type:'attack',id:u.id,target});
  if(o.guard)out.push({type:'guard',id:u.id});
 }
 return out;
}
export function solve(start,{width=24,maxNodes=140}={}){
 const reference=runReference(start);if(reference.state.status==='won')return reference;
 let beam=[{s:start,orders:[]}],failed=new Set();
 for(let depth=0;depth<maxNodes;depth++){
  const candidates=[];
  for(const {s,orders} of beam){
   for(const a of [...stepOptions(s),{type:'end'}]){
    if(!B.preview(s,a).ok)continue;
    const z=act(s,a),chain=orders.concat(a);
    if(z.status==='won')return {orders:chain,state:z,depth};
    if(z.status!=='playing')continue;
    const key=hash(z);if(failed.has(key))continue;failed.add(key);
    // Forward progress avoids beam stagnating on multiple equivalent within-turn paths.
    const priority=score(z,chain.length)-Math.max(0,z.round-3)*3;
    candidates.push({s:z,orders:chain,priority});
   }
  }
  beam=candidates.sort((a,b)=>b.priority-a.priority).slice(0,width);
  if(!beam.length)break;
 }
 throw Error('QA beam found no win, widen or examine scenario balance. Best '+JSON.stringify(beam[0]?.s));
}
export function passive(start){
 let s=start;const orders=[];
 for(let n=0;n<24&&s.status==='playing';n++){const a={type:'end'};s=act(s,a);orders.push(a)}
 if(s.status!=='lost')throw Error('Passivity never actually loses');return {state:s,orders}
}
export const replay=(state,orders)=>orders.reduce(act,state);
const referenceRows=[
 [['bows',2,1,'rangers'],['mei',4,2,'spears'],['horse',3,4,'raiders']],
 [['bows',3,2,'rangers'],['mei',4,1,'rangers'],['horse',null,null,'raiders']],
 [['bows',2,1,'raiders'],['mei',5,2,'gate'],['horse',4,4,'guard']],
 [['bows',4,2,'spears'],['mei',null,null,'gate'],['horse',5,3,'guard']],
 [['bows',null,null,'spears'],['mei',null,null,'gate'],['horse',null,null,'guard']],
 [['bows',5,1,'guard'],['mei',null,null,'gate'],['horse',null,null,'guard']],
 [['bows',null,null,'warden'],['horse',5,2,'warden']],
 [['bows',null,null,'warden'],['horse',null,null,'warden']],
];
function runReference(s){
 const orders=[];const go=(a)=>{if(s.status==='playing'&&B.preview(s,a).ok){s=act(s,a);orders.push(a)}};
 for(const row of referenceRows){
  for(const [id,x,y,target] of row){if(x!==null)go({id,x,y,type:'move'});go(target==='guard'?{type:'guard',id}:{type:'attack',id,target})}
  go({type:'end'});
 }
 return {state:s,orders};
}
if(process.argv[1]?.endsWith('tactical-qa-policy.mjs')){
 let seed=+(process.argv[2]||1560);const start=B.newBattle({seed,difficulty:process.argv[3]||'standard'});const v=solve(start,{width:64});const loss=passive(start);
 console.log(JSON.stringify({victory:{round:v.state.round,orders:v.orders,gate:v.state.gate,objective:v.state.objective},loss:{round:loss.state.round,orders:loss.orders}},null,2));
}
