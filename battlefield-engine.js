// 獨立、可重播的棋盤戰場。經營戰役與存檔完全不參與。
// Matched-input deterministic state transition; previews never roll RNG.
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(freeze)}return x};
const failure=msg=>{throw Error(msg)}, needs=(yes,msg)=>{if(!yes)failure(msg)};
const clone=x=>structuredClone(x);
const cap=(n,low,high)=>Math.max(low,Math.min(high,n));
const coords=u=>({x:u.x,y:u.y});
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const rng=s=>{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296};
export const TERRAINS=freeze({
 plain:{id:'plain',name:'原野',move:1,cover:0}, forest:{id:'forest',name:'林地',move:2,cover:5},
 hill:{id:'hill',name:'高地',move:2,cover:3}, river:{id:'river',name:'急流',move:Infinity,cover:0},
 bridge:{id:'bridge',name:'渡口',move:1,cover:0}, wall:{id:'wall',name:'石牆',move:Infinity,cover:0},
 gate:{id:'gate',name:'木門',move:1,cover:0}, keep:{id:'keep',name:'本丸',move:1,cover:4},
});
const tiles={p:'plain',f:'forest',h:'hill',r:'river',b:'bridge',w:'wall',g:'gate',k:'keep'};
export const BOARD=freeze({width:8,height:6,rows:[
 'pfhrpfwh','ppfrphwp','pppbppgk','pfprppwp','pppbfhwf','phprpfhp',
].map(s=>[...s].map(t=>tiles[t]))});
export const terrainAt=(x,y)=>TERRAINS[BOARD.rows[y]?.[x]];
export const UNIT_TYPES=freeze({
 infantry:{id:'infantry',name:'足輕',move:3,range:1,power:28,armor:3,gatePower:30,description:'近身佔位，拆門最有效。'},
 archer:{id:'archer',name:'弓隊',move:3,range:3,power:26,armor:0,gatePower:8,description:'隔格射擊，從高地出手射程增一格；箭不能越過尚完整的城牆與城門。'},
 cavalry:{id:'cavalry',name:'騎兵',move:4,range:1,power:31,armor:1,gatePower:16,description:'平地機動，越林代價較高；移動兩格後在平地近戰有衝鋒。'},
});
const catalogue=freeze([
 // id, name, team, kind, x, y, strength
 ['mei','梅一刀','player','infantry',1,2,128],
 ['bows','弓奉行','player','archer',1,1,96],
 ['horse','紅梅騎隊','player','cavalry',1,4,110],
 ['spears','門前足輕','enemy','infantry',5,2,75],
 ['rangers','城外弓眾','enemy','archer',5,1,67],
 ['raiders','渡口騎隊','enemy','cavalry',4,4,73],
 ['warden','本丸守備','enemy','infantry',7,3,80],
]);
export const isActive=u=>!!u&&u.hp>0&&u.morale>0;
const player=u=>u.side==='player', active=s=>s.units.filter(isActive);
const unit=(s,id)=>s.units.find(u=>u.id===id);
const getAt=(s,x,y)=>active(s).find(u=>u.x===x&&u.y===y);
const opposite=u=>u.side==='player'?'enemy':'player';
const geo=u=>terrainAt(u.x,u.y);
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const same=(a,b)=>a.x===b.x&&a.y===b.y;
const hard=s=>s.difficulty==='hard';
const key=(x,y)=>y*BOARD.width+x;
const command=(s,g)=>{s.log.unshift({round:s.round,side:g.side??'world',kind:g.type,text:g.text});s.events.push(g);if(s.log.length>96)s.log.length=96;};
export function newBattle({seed=1560,difficulty='standard'}={}){
 needs(Number.isSafeInteger(seed)&&seed>=0&&seed<=0xffffffff,'種子需為非負的 32 位整數');
 needs(difficulty==='standard'||difficulty==='hard','未知難度');
 const units=catalogue.map(([id,name,side,kind,x,y,base])=>{
  const maxHp=base+(difficulty==='hard'&&side==='enemy'?12:0);
  return {id,name,side,kind,x,y,hp:maxHp,maxHp,morale:100,moves:0,acted:false,guard:false};
 });
 const maxHp=difficulty==='hard'?66:52;
 return {seed,rng:seed,difficulty,round:1,units,gate:{x:6,y:2,hp:maxHp,maxHp},status:'playing',log:[
  {round:1,side:'world',kind:'start',text:'犬山外城，薄霧初散。可攻破前門，或沿南側山道迂迴。'}
 ],events:[],objective:{x:7,y:2,maxRounds:difficulty==='hard'?14:16,hold:0,holdRequired:1}};
}
const blocked=(s,x,y)=>{const g=terrainAt(x,y);return !g||g.id==='wall'||g.id==='gate'&&s.gate.hp>0;};
const moveCost=(u,g)=>g.move+(u.kind==='cavalry'&&g.id==='forest'?1:0);
function moves(s,u){
 if(!isActive(u)||u.acted||u.moves>0)return [];
 const limit=UNIT_TYPES[u.kind].move,start=key(u.x,u.y),old=new Map([[start,0]]),queued=[{x:u.x,y:u.y,cost:0,path:[]}],found=new Map();
 while(queued.length){
  queued.sort((a,b)=>a.cost-b.cost);
  const item=queued.shift();if(item.cost!==old.get(key(item.x,item.y)))continue;
  for(const [dx,dy] of directions){
   const x=item.x+dx,y=item.y+dy,g=terrainAt(x,y);
   if(blocked(s,x,y)||getAt(s,x,y))continue;
   const cost=item.cost+moveCost(u,g),k=key(x,y);if(cost>limit||cost>=(old.get(k)??Infinity))continue;
   const p={x,y,cost,path:[...item.path,{x,y}]};
   found.set(k,p);old.set(k,cost);queued.push(p);
  }
 }
 return [...found.values()].sort((a,b)=>a.cost-b.cost||a.y-b.y||a.x-b.x);
}
const lineClear=(s,a,b)=>{
 const steps=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
 for(let i=1;i<steps;i++){const x=Math.round(a.x+(b.x-a.x)*i/steps),y=Math.round(a.y+(b.y-a.y)*i/steps);if(blocked(s,x,y))return false;}
 return true;
};
function attack(s,u,t,gate=false){
 const skill=UNIT_TYPES[u.kind],tile=geo(u),where=gate?'木門':t.name;
 const range=gate?1:skill.range+(u.kind==='archer'&&tile.id==='hill'?1:0),distance=dist(u,t);
 needs(distance>=1&&distance<=range,'超出射程：'+where+'距離 '+distance+' 格，'+u.name+'可攻 '+range+' 格');
 needs(u.kind!=='archer'||gate||lineClear(s,u,t),'石牆或關閉的門遮斷射線');
 let cover=0,armor=0,guard=false,charge=false,flank=false,commandBoost=false;
 if(!gate){
  const other=geo(t);cover=other.cover+(u.kind==='archer'&&other.id==='forest'?4:0);armor=UNIT_TYPES[t.kind].armor;guard=t.guard;
  charge=u.kind==='cavalry'&&u.moves>=2&&(tile.id==='plain'||tile.id==='bridge')&&(other.id==='plain'||other.id==='bridge');
  flank=active(s).some(v=>v.id!==u.id&&v.side===u.side&&dist(v,t)===1);
  commandBoost=u.side==='player'&&u.id!=='mei'&&isActive(unit(s,'mei'))&&dist(u,unit(s,'mei'))<=2;
 }
 const force=gate?skill.gatePower:(skill.power+(u.id==='mei'?3:0));
 const strength=.53+.47*u.hp/u.maxHp,resolve=.70+.30*u.morale/100;
 const formation=(charge?8:0)+(flank?4:0)+(commandBoost?3:0)+(tile.id==='hill'&&!gate?2:0);
 const center=Math.max(4,Math.round((force*strength*resolve+formation-cover-armor)*(guard?.6:1)));
 const spread=gate?2:3;
 return {ok:true,reason:'',cost:1,range,distance,cover,armor,guard,charge,flank,commandBoost,damage:center,minDamage:Math.max(1,center-spread),maxDamage:center+spread,target:gate?'gate':t.id,x:t.x,y:t.y};
}
function check(s,a,side='player'){
 needs(s&&Array.isArray(s.units)&&a&&typeof a==='object','無效戰場命令');
 needs(s.status==='playing','本役已結束，請重試或離開戰場');
 if(a.type==='end'){needs(side==='player','不可替敵軍結束回合');return {ok:true,reason:''};}
 const u=unit(s,a.id);needs(isActive(u)&&u.side===side,'只能命令仍在場的己方部隊');
 needs(!u.acted,'部隊已在本回合出手或固守');
 if(a.type==='move'){
  needs(u.moves===0,'此部隊本回合已移動');needs(Number.isInteger(a.x)&&Number.isInteger(a.y)&&terrainAt(a.x,a.y),'請選擇棋盤內的格');
  needs(!getAt(s,a.x,a.y),'目的地已有部隊佔領');needs(terrainAt(a.x,a.y).id!=='river','急流不可通行，請走渡口');
  needs(!blocked(s,a.x,a.y),'石牆或關閉的門不可通行');
  const route=moves(s,u).find(t=>t.x===a.x&&t.y===a.y);needs(route,'沒有可達路徑，或地形超出本次移動力');
  return {ok:true,reason:'',...route};
 }
 if(a.type==='guard')return {ok:true,reason:'',morale:Math.min(100-u.morale,6),defense:.40};
 if(a.type==='attack'){
  if(a.target==='gate'){needs(s.gate.hp>0,'木門已毀');return attack(s,u,s.gate,true)}
  const t=unit(s,a.target);needs(isActive(t)&&t.side!==u.side,'請選擇仍在場的敵軍');
  return attack(s,u,t);
 }
 return failure('未知戰場命令');
}
export function preview(s,a){try{return check(s,a)}catch(err){return {ok:false,reason:err.message}}}
function listed(s,u){
 const options={move:[],attack:[],guard:false};if(!isActive(u)||u.acted)return options;
 options.move=moves(s,u);options.guard=true;
 for(const t of active(s))if(t.side!==u.side){try{options.attack.push(attack(s,u,t))}catch{}}
 if(u.side==='player'&&s.gate.hp>0){try{options.attack.push(attack(s,u,s.gate,true))}catch{}}
 return options;
}
export function options(s,id){
 const u=unit(s,id);return s.status==='playing'&&u?.side==='player'?listed(s,u):{move:[],attack:[],guard:false};
}
function move(s,u,a,p){
 const from=coords(u);u.x=a.x;u.y=a.y;u.moves=p.cost;
 command(s,{type:'move',side:u.side,actor:u.id,from,to:coords(u),path:p.path,text:u.name+'抵達'+geo(u).name+'（'+(u.x+1)+','+(u.y+1)+'）。'});
}
function guard(s,u){
 u.acted=true;u.guard=true;u.morale=Math.min(100,u.morale+6);
 command(s,{type:'guard',side:u.side,actor:u.id,from:coords(u),to:coords(u),text:u.name+'結陣固守。'});
}
function strike(s,u,a,p){
 u.acted=true;
 const g=a.target==='gate',t=g?s.gate:unit(s,a.target),rolled=p.minDamage+Math.floor(rng(s)*(p.maxDamage-p.minDamage+1));
 const damage=Math.min(rolled,t.hp);t.hp-=damage;
 if(!g)t.morale=Math.max(0,t.morale-Math.floor(damage*.51)-(p.charge?6:0)-(p.flank?4:0));
 const routed=!g&&!isActive(t);
 if(routed){
  // A visible rout shakes nearby troops, but does not chain all the way across the board.
  for(const v of active(s))if(v.side===t.side&&dist(v,t)<=2)v.morale=Math.max(1,v.morale-(t.id==='mei'?18:8));
 }
 const suffix=routed?'，'+t.name+'退出戰線':'';
 const bonuses=[p.charge?'衝鋒':'',p.flank?'側擊':'',p.commandBoost?'梅旗鼓舞':'',p.guard?'受固守減免':''].filter(Boolean);
 command(s,{type:'attack',side:u.side,actor:u.id,target:a.target,from:coords(u),to:coords(t),damage,routed,
  text:u.name+(g?'擊打木門':'攻擊'+t.name)+'，造成 '+damage+' '+(g?'城門傷害':'損兵')+(bonuses.length?'（'+bonuses.join('、')+'）':'')+suffix+'。'});
 if(g&&t.hp===0)command(s,{type:'breach',side:u.side,actor:u.id,target:'gate',from:coords(u),to:coords(t),text:'城門已破，正面道路打開。'});
}
function terminal(s,status,text){
 s.status=status;command(s,{type:status,side:'world',text});
}
function outcome(s){
 if(!active(s).some(player)){terminal(s,'lost','梅軍全數潰退，攻城失敗。');return true;}
 if(!active(s).some(u=>!player(u))){terminal(s,'won','敵軍全數退出戰線，梅家取得外城。');return true;}
 return false;
}
function routeDistance(s,x,y,target){
 // Enemy path intent measures actual open routes, rather than heading into the river or stone.
 const queue=[[x,y,0]],seen=new Set([key(x,y)]);
 for(let cursor=0;cursor<queue.length;cursor++){
  const [cx,cy,d]=queue[cursor];if(cx===target.x&&cy===target.y)return d;
  for(const [dx,dy] of directions){
   const nx=cx+dx,ny=cy+dy,k=key(nx,ny);if(seen.has(k)||blocked(s,nx,ny)||!Number.isFinite(terrainAt(nx,ny)?.move))continue;
   queue.push([nx,ny,d+1]);seen.add(k);
  }
 }
 return 48;
}
function enemy(s,u){
 if(!isActive(u)||s.status!=='playing')return;
 u.acted=false;u.moves=0;u.guard=false;
 const occupied=getAt(s,s.objective.x,s.objective.y),inside=!!occupied&&player(occupied);
 const playerUnits=active(s).filter(player);
 const candidates=[null,...moves(s,u)];
 const scored=candidates.map((p,i)=>{
  const stand=p?{...u,x:p.x,y:p.y,moves:p.cost}:u;
  const tile=geo(stand);
  const hit=playerUnits.flatMap(t=>{
   try{const plan=attack(s,stand,t);const value=plan.damage+(plan.minDamage>=t.hp?20:0)+(inside&&t.id===occupied.id?22:0)+(hard(s)&&t.id==='bows'?5:0);
    return [{plan,value,t}];}catch{return [];}
  }).sort((a,b)=>b.value-a.value||a.plan.target.localeCompare(b.plan.target))[0];
  let approach;
  if(u.id==='warden'&&!inside){
   const intruders=playerUnits.filter(t=>t.x>=6&&t.y>=2);
   approach=intruders.length?Math.min(...intruders.map(t=>routeDistance(s,stand.x,stand.y,t))):routeDistance(s,stand.x,stand.y,s.objective);
  }else approach=Math.min(...playerUnits.map(t=>routeDistance(s,stand.x,stand.y,t)+(inside&&t.id!==occupied.id?3:0)));
  const danger=u.kind==='archer'&&!hard(s)?0:playerUnits.filter(t=>dist(t,stand)===1).length*3;
  const cover=tile.cover*(u.kind==='archer'?1.4:.72)+(u.kind==='archer'&&tile.id==='hill'?3:0);
  const stayOnPoint=inside?0:u.id==='warden'&&same(stand,s.objective)?7:0;
  const central=u.id==='warden'&&!inside&&stand.x<6?10:0;
  return {p,i,hit,score:(hit?40+hit.value:0)-approach*(inside?5:3.4)+cover+stayOnPoint-danger-central-(p?.cost??0)*.45};
 }).sort((a,b)=>b.score-a.score||a.i-b.i);
 const plan=scored[0];
 if(plan.p)move(s,u,plan.p,plan.p);
 if(plan.hit){strike(s,u,{target:plan.hit.plan.target},plan.hit.plan);outcome(s);}
 else guard(s,u);
}
export function apply(state,order){
 const p=check(state,order),s=clone(state);s.events=[];
 if(order.type==='end'){
  command(s,{type:'phase',side:'enemy',text:'敵軍反擊。'});
  const stepped=active(s).filter(u=>!player(u)); // Important: resolve in a stable, reproducible order.
  for(const enemyUnit of stepped)enemy(s,enemyUnit);
  if(s.status!=='playing')return s;
  const holder=getAt(s,s.objective.x,s.objective.y);
  s.objective.hold=holder?.side==='player'?s.objective.hold+1:0;
  if(s.objective.hold>=s.objective.holdRequired){terminal(s,'won',holder.name+'守住本丸至敵軍回合結束，梅家取得外城。');return s;}
  if(s.round>=s.objective.maxRounds){terminal(s,'lost','限期已到，梅軍沒有取得本丸，奉令撤退。');return s;}
  s.round++;
  for(const u of active(s).filter(player)){u.acted=false;u.moves=0;u.guard=false;if(u.id!=='mei'&&isActive(unit(s,'mei'))&&dist(u,unit(s,'mei'))<=1)u.morale=Math.min(100,u.morale+3);}
  command(s,{type:'phase',side:'player',text:'第 '+s.round+' 回合，梅軍待命。'});
  return s;
 }
 const u=unit(s,order.id);
 if(order.type==='move')move(s,u,order,p);
 else if(order.type==='attack'){strike(s,u,order,p);outcome(s);}
 else if(order.type==='guard')guard(s,u);
 return s;
}
