// Deterministic, DOM-free campaign engine. All successful commands return a new state.
// No asset/UI code or external service is required; player decisions are the only clock.
import {HERO,CORE_ROSTER_IDS,CASTLES,OFFICERS,FACTIONS,TROOPS,FORMATIONS,POLICIES,DIPLOMACY,EVENTS,ROADS,TERRAIN} from './data.js';
export * from './data.js';
const keys=Object.keys, vals=Object.values, entries=Object.entries;
const has=(a,k)=>typeof k==='string' && Object.hasOwn(a,k);
const clone=x=>structuredClone(x), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), int=Math.round;
const fail=m=>{throw new Error(m)}, req=(c,m)=>{if(!c)fail(m)};
const seasonNames=['冬','春','夏','秋'];
const castleIds=keys(CASTLES), officerIds=keys(OFFICERS), rivalIds=keys(FACTIONS).filter(x=>x!==HERO);
const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
const freeTreaty=(s,a,b)=>a===b?true:(a===HERO||b===HERO ? s.treaties[a===HERO?b:a] : s.npcDeals[edge(a,b)])?.until>=s.turn;
const rng=s=>{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;};
export const neighbors=id=>ROADS.filter(x=>x.includes(id)).map(x=>x[0]===id?x[1]:x[0]);
export const lands=(s,f=HERO)=>castleIds.filter(id=>s.castles[id].owner===f);
export const availableOfficers=(s,f=HERO)=>officerIds.filter(id=>s.officers[id].owner===f&&!s.officers[id].used);
export const calendar=s=>{const t=s.turn-1,m=(t+3)%12+1;return {year:1560+Math.floor((t+3)/12),month:m,season:seasonNames[Math.floor((m%12)/3)],weather:s.weather};};
const choiceWeather=(s,m)=>{const p=rng(s);return ([12,1,2].includes(m)&&p<.6)?'雪':([6,7,9].includes(m)&&p<.62||p<.14)?'雨':'晴';};
const lord=(s,id,f)=>officerIds.find(k=>OFFICERS[k].home===id&&s.officers[k].owner===f);
const apty={S:1.16,A:1.09,B:1,C:.92};
const logs=(s,kind,title,text)=>{s.log.unshift({turn:s.turn,kind,title,text});if(s.log.length>100)s.log.length=100;};
const reports=(s,r)=>{s.reports.unshift(r);if(s.reports.length>40)s.reports.length=40;};
export const objective=s=>s.status==='lost'?'梅家領地盡失。可開新局再起。':s.status==='free'?'自由經營：可繼續收復諸城。':s.status==='won'?'天下布武已成，可繼續自由經營。':('持有稻葉山城與至少 7 城，並進入第 12 月評定（現有 '+lands(s).length+' 城，'+(s.castles.inabayama.owner===HERO?'已控制':'未控制')+'稻葉山）。');
export function newGame({seed=1560,difficulty='standard'}={}) {
 req(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff,'種子需為非負的 32 位整數');req(['standard','hard'].includes(difficulty),'未知難度');
 const s={version:1,seed,rng:seed,difficulty,turn:1,ap:3,gold:330,food:620,castleSeed:'owari',weather:'晴',castles:{},officers:{},treaties:{},npcDeals:{},npc:{},log:[],reports:[],event:null,milestones:[],status:'playing',ferryUntil:0};
 for(const [id,c] of entries(CASTLES))s.castles[id]={owner:c.owner,troops:Math.round(c.garrison*(c.owner===HERO?1:difficulty==='hard'?1.55:1.32)),order:70,wall:id==='inabayama'?49:c.terrain==='mountain'?32:20,farm:1,market:1};
 for(const id of officerIds)s.officers[id]={owner:OFFICERS[id].faction,used:false};
 for(const f of rivalIds)s.npc[f]={gold:150,food:330};
 s.standing=Object.fromEntries(rivalIds.map(f=>[f,({oda:5,takeda:10,saito:8,azai:52,imagawa:40,uesugi:36,matsudaira:40})[f]]));
 logs(s,'story','序章 · 尾張風起','永祿三年架空戰局。梅一刀與木下藤吉郎在小牧山展旗，旌旗之外，七家各有盤算。');return s;
}
export function economy(s,f=HERO) {
 const cc=lands(s,f).map(k=>s.castles[k]),m=calendar(s).month, harvest=m===9||m===10;
 const gold=cc.reduce((v,c)=>v+int(19+c.market*12+c.order*.17),0);
 const upkeep=cc.reduce((v,c)=>v+Math.ceil(c.troops/55),0);
 const produced=cc.reduce((v,c)=>v+int((25+12*c.farm+c.order*.12)*(harvest?2.1:([12,1,2].includes(m)?.73:1))),0);
 const trade=f===HERO?vals(s.treaties).filter(t=>t.kind==='alliance'&&t.until>=s.turn).length*18:0;
 return {gold:gold+trade,food:produced-upkeep+trade,upkeep,produced,trade,harvest};
}
const wallet=(s,f)=>f===HERO?s:s.npc[f];
const prefLord=(s,city,owner)=>{const o=lord(s,city,owner);return o?OFFICERS[o]:null};
function passive(id,troop,formation,terrain,weather,season) {
 const condition=OFFICERS[id]?.skill.conditions;
 if(condition){
  const tags=new Set(['always',troop,formation,terrain,({晴:'clear',雨:'rain',雪:'snow'})[weather],season]);
  const factors=[1,1,1,1];
  for(const [when,...bonus] of condition)if(when.split('+').every(tag=>tags.has(tag)))bonus.forEach((v,i)=>factors[i]+=v/100);
  return factors;
 }
 const t=troop, k=1; switch(id) {
 case 'mei': return [1.19,1.14,.88,1];
 case 'nobunaga': return [t==='gun'?1.28:1.08,t==='gun'?1.18:1.03,1,1];
 case 'katsuie':return [t==='foot'?1.24:1.1,1.13,1.04,1];
 case 'mitsuhide':return [terrain==='plain'?1.06:1.29,1.04,.95,1];
 case 'tokichiro':return [1.02,1.22,.96,.73];
 case 'ieyasu':return [1.06,formation==='scale'?1.24:1.11,.79,1];
 case 'naotora':return [t==='bow'?1.2:1.06,1.03,.78,1];
 case 'yoshimoto':return [t==='bow'?1.28:1.06,t==='bow'?1.19:1.04,1,1];
 case 'shingen':return [t==='horse'&&terrain==='plain'?1.37:1.12,1.01,.94,1];
 case 'kenshin':return [terrain==='mountain'||season==='冬'?1.29:1.14,1.05,.94,1];
 case 'tatsuoki':return [1.03,1.31,.94,1];
 case 'nagamasa':return [terrain==='river'||formation==='wing'?1.28:1.08,1.02,.97,.87];
 default:return [k,k,k,k];
 }}
function skillPack(ids,params,owner=HERO){
 let buffs=[1,1,1,1],effects=[];ids.forEach((id,i)=>{const level=OFFICERS[id].skillLevel/10; const q=passive(id,...params);const intensity=(i===0?1:owner===HERO?.68:.32)*level;
 const factors=q.map(v=>1+(v-1)*intensity);effects.push({officer:id,field:factors[0],siege:factors[1],loss:factors[2],supply:factors[3]});buffs=buffs.map((v,j)=>v*factors[j]);});return {buffs,effects};
}
const odds=(power,threshold,spread)=>clamp(int((1+spread-threshold/power)/(2*spread)*100),0,100);
const validCity=(s,id)=>{req(has(s.castles,id),'請選擇城池');return s.castles[id]};
const guards=(s,action,owner=HERO)=>{
 const {from,to,leader,deputy,troop,formation,men}=action;
 const home=validCity(s,from),target=validCity(s,to);
 req(home.owner===owner,'起點不是己方城池');req(target.owner!==owner,'不可討伐自己的城池');req(neighbors(from).includes(to),'兩城須由一段直接道路相連');
 if(owner===HERO)req(!s.reports.some(r=>r.turn===s.turn&&r.win&&r.to===from&&r.attacker===HERO),'新佔城正在整編，請待下個月再從此地出陣');
 req(!freeTreaty(s,owner,target.owner),'盟約／停戰仍有效，不能出陣');
 if(owner===HERO){req(has(s.officers,leader)&&s.officers[leader].owner===owner,'主將不屬於本家');req(!s.officers[leader].used,'主將本月已任職');}
 if(deputy){req(has(s.officers,deputy)&&s.officers[deputy].owner===owner,'副將不屬於本家');req(deputy!==leader,'主將與副將不可重複');if(owner===HERO)req(!s.officers[deputy].used,'副將本月已任職');}
 req(has(TROOPS,troop)&&has(FORMATIONS,formation),'兵種或陣形無效');req(Number.isSafeInteger(men)&&men>=80,'每支軍至少 80 兵');
 req(men<=home.troops-50,'本城至少須留 50 守兵');
 return {home,target};
};
function battlePreview(s,a,owner=HERO) {
 const {home,target}=guards(s,a,owner);
 const {from,to,men,leader,deputy,troop,formation}=a;
 const l=OFFICERS[leader], d=OFFICERS[deputy], tgt=CASTLES[to], tr=TROOPS[troop], form=FORMATIONS[formation],terrain=tgt.terrain;
 const line=[leader,deputy].filter(id=>has(OFFICERS,id)), params=[troop,formation,terrain,s.weather,calendar(s).season], {buffs:b,effects}=skillPack(line,params,owner);
 const supplyDistance=1+Math.hypot(CASTLES[from].x-tgt.x,CASTLES[from].y-tgt.y)/100;
 const linesOfSupply=owner===HERO&&s.difficulty==='hard'?1+Math.max(0,lands(s).length-1)*.07:1;
 const costFood=Math.ceil(men*linesOfSupply*.105*tr.supply*supplyDistance*b[3]*(terrain==='mountain'?1.17:1)*(s.weather==='雪'?1.12:1)*(owner===HERO&&s.ferryUntil>=s.turn?.8:1));
 req(wallet(s,owner).food>=costFood,'糧道不足：本次出兵需 '+costFood+' 糧');
 const quality=l?(.69+(l.stats.lead*.5+l.stats.valor*.35+l.stats.wit*.15)/180):.98;
 const deputyPower=d?1+(d.stats.lead+d.stats.wit)/1650:1;
 const aptitude=l?apty[l.apt[troop]]:1;
 const weather=s.weather!=='晴'?(troop==='gun'?.77:troop==='horse'?.89:troop==='bow'?.96:1):1;
 const envelope=(formation==='wing'&&terrain!=='plain')?1.16:1;
 const cohesion=.87+home.order/520;
 const field=men*quality*deputyPower*aptitude*tr.field*tr.terrain[terrain]*form.field*b[0]*weather*envelope*cohesion;
 const opposingLord=prefLord(s,to,target.owner);
 const defOfficer=opposingLord?(.85+opposingLord.stats.lead/360):1;
 const fieldDef=Math.max(48,target.troops)*(.89+target.order/400)*defOfficer*(terrain==='mountain'?1.09:terrain==='river'?1.06:1);
 const fortSize=target.wall*(tgt.id==='inabayama'?5.0:3.7);
 const siege=men*quality*deputyPower*aptitude*tr.siege*form.siege*b[1]*cohesion;
 const siegeDef=(Math.max(28,target.troops*.65)+fortSize)*defOfficer*(opposingLord?.id==='tatsuoki'?1.16:1);
 const fieldOdds=odds(field,fieldDef,.19),siegeOdds=odds(siege,siegeDef,.18),pct=fieldOdds*siegeOdds/100;
 const risk=pct>=85?'優勢':pct>=55?'互有勝算':pct>=25?'苦戰':'風險極高';
 return {ok:true,reason:'',costFood,effects,attackPower:int(field),defensePower:int(fieldDef),siegePower:int(siege),wallPower:int(siegeDef),fieldOdds,siegeOdds,risk,terrain,lossFactor:b[2]*form.loss,notes:[
 TERRAIN[terrain]+' · '+tr.name+' 地形修正 '+Math.round(tr.terrain[terrain]*100)+'%；'+s.weather+'天行軍。',
 form.name+'：'+form.description,
 '守軍 '+target.troops+'、城防 '+target.wall+'；先野戰，再破門。判定包含戰況波動。',
 '兵糧 '+costFood+'，出陣後起點留守 '+(home.troops-men)+' 兵。'
 ]};
}
const cityActions=['govern','attack','diplomacy','transfer'];
const fees={relief:[0,45],buy:[60,0],train:[0,50],ferry:[50,0],shelter:[0,50],host:[40,0],stall:[20,0]};
function inspect(s,a){
 req(s&&s.version===1&&a&&typeof a==='object','無效命令');req(s.status!=='lost','本家已失去所有城池，請另開新局');
 if(s.status==='won')req(a.type==='continue','先確認勝利，進入自由經營');if(cityActions.includes(a.type))req(s.ap>0,'本月軍令已用盡，請結束本月');
 switch(a.type){
 case 'attack':{const costAP=s.difficulty==='hard'?2:1;req(s.ap>=costAP,'困難遠征需要兩道軍令，本月軍令不足');return {...battlePreview(s,a),costAP};}
 case 'govern':{const c=validCity(s,a.castle),p=POLICIES[a.policy];req(c.owner===HERO,'只能治理自家城邑');req(has(POLICIES,a.policy),'未知政策');if(a.officer){req(has(s.officers,a.officer)&&s.officers[a.officer].owner===HERO,'任命的武將不在本家');req(!s.officers[a.officer].used,'該武將本月已任職');}
 req(s.gold>=p.gold&&s.food>=p.food,'資源不足：需要金 '+p.gold+'、糧 '+p.food);if(['farm','market'].includes(a.policy))req(c[a.policy]<10,'此設施已達 10 級');if(a.policy==='patrol')req(c.order<100,'治安已滿');if(a.policy==='fortify')req(c.wall<100,'城防已滿');if(a.policy==='recruit'){req(c.order>=25,'治安低於 25，民眾拒絕徵募');req(c.troops<6000,'駐軍已滿');}return {ok:true,reason:'',costFood:p.food,costGold:p.gold};}
 case 'transfer':{const f=validCity(s,a.from),to=validCity(s,a.to);req(f.owner===HERO&&to.owner===HERO&&neighbors(a.from).includes(a.to),'只能在相鄰的自家城池間調兵');req(Number.isSafeInteger(a.men)&&a.men>=10&&a.men<=f.troops-50,'至少調動 10 兵，原城留守 50 兵');req(to.troops+a.men<=6000,'抵達城池的容兵不足');const costFood=Math.ceil(a.men*.045);req(s.food>=costFood,'調兵糧草不足');return {ok:true,reason:'',costFood};}
 case 'diplomacy':{const f=a.faction;req(has(FACTIONS,f)&&f!==HERO&&lands(s,f).length>0,'對方勢力已消失或無效');req(has(DIPLOMACY,a.kind),'未知條約');const term=DIPLOMACY[a.kind];const old=s.treaties[f];req(!old||old.until<s.turn||(a.kind==='alliance'&&old.kind==='truce'),'有效條約不需重簽');req(s.gold>=term.gold,'使節禮金不足：需 '+term.gold+' 金');
 const score=s.standing[f]+Math.min(20,lands(s).length*3)+(old?.kind==='truce'?23:0);const threshold=a.kind==='truce'?0:48;req(score>=threshold,'對方不願結盟：先議和建立信任，或擴大領地');return {ok:true,reason:'',costGold:term.gold,duration:term.duration};}
 case 'end':req(!s.event,'請先處理當月的評定事件');return {ok:true,reason:''};
 case 'event':{req(s.event&&s.event.choices.some(x=>x.id===a.choice),'沒有待處理的此選項');const [g,f]=fees[a.choice]||[0,0];req(s.gold>=g&&s.food>=f,'這個選擇的金或兵糧不足，請選另一項');return {ok:true,reason:'',costFood:f,costGold:g};}
 case 'continue':req(s.status==='won','尚未達成戰役勝利');return {ok:true,reason:''};
 default:fail('未知的軍令');
 }}
export function preview(s,a){try{return inspect(s,a)}catch(e){return {ok:false,reason:e.message}} }
function settleBattle(s,a,owner=HERO) {
 const p=battlePreview(s,a,owner),h=s.castles[a.from],t=s.castles[a.to],former=t.owner;
 const army=a.men,enemy=t.troops,wall=t.wall;wallet(s,owner).food-=p.costFood;h.troops-=army;
 const fieldRoll=.81+.38*rng(s), siegeRoll=.82+.36*rng(s);
 const field=p.attackPower*fieldRoll>=p.defensePower, win=field&&p.siegePower*siegeRoll>=p.wallPower;
 const committed=int(Math.min(army*.8,Math.max(10,enemy*(field?.19:.32)*p.lossFactor+(field?wall*(win?.38:.82):0))));
 const dead=clamp(committed,1,army-1),survive=army-dead;
 const defendersLost=clamp(int(Math.min(enemy*(win?.60:(field?.52:.28)),army*(field?.36:.22))),0,enemy);
 const lines=[
 '軍議｜'+FACTIONS[owner].name+'從'+CASTLES[a.from].name+'出兵 '+army+'，運糧 '+p.costFood+'；目標駐軍 '+enemy+'。',
 '接戰｜'+TERRAIN[p.terrain]+'／'+s.weather+'；'+TROOPS[a.troop].name+'以'+FORMATIONS[a.formation].name+'展開。野戰勢 '+p.attackPower+' 對 '+p.defensePower+'。',
 ];
 for(const e of p.effects){const o=OFFICERS[e.officer],fm=k=>Math.round((e[k]-1)*100),n=v=>(v>0?'+':'')+v+'%；';lines.push('戰法｜'+o.name+' · '+o.skill.name+'（'+o.skillLevel+' 級）：野戰 '+n(fm('field'))+'破城 '+n(fm('siege'))+'損兵 '+n(fm('loss'))+'軍糧 '+n(fm('supply')).replace('；','。'));}
 lines.push('野戰｜'+(field?'擊退城外守軍，推至城門。':'前鋒受阻，全軍有序後撤；未展開攻城。'));
 if(field)lines.push('攻城｜破城勢 '+p.siegePower+' 對守禦 '+p.wallPower+'；'+(win?'城門失守，守軍退散。':'城牆未破；我方折返，城垣已受損。'));
 const joined=[];if(win){
  t.owner=owner;t.troops=survive;t.wall=Math.max(5,int(wall*.67));t.order=clamp(t.order-8,20,100);
  for(const id of officerIds){if(id!==HERO&&OFFICERS[id].home===a.to&&s.officers[id].owner===former){s.officers[id].owner=owner;s.officers[id].used=true;joined.push(OFFICERS[id].name);}}
 }else{h.troops+=survive;t.troops=enemy-defendersLost;if(field)t.wall=Math.max(3,wall-12);}
 lines.push('點兵｜出陣軍損 '+dead+'，'+survive+' 人'+(win?'留駐新城。':'撤回原城。')+'守軍損 '+defendersLost+(win?'，餘 '+(enemy-defendersLost)+' 人撤離。':'。'));
 if(joined.length)lines.push('人事｜'+joined.join('、')+'轉仕'+FACTIONS[owner].name+'，下月可任職。');
 if(!lands(s,former).length){lines.push('變局｜'+FACTIONS[former].name+'失去最後領地。');if(former!==HERO){delete s.treaties[former];for(const e of keys(s.npcDeals))if(e.split(':').includes(former))delete s.npcDeals[e];}}
 const title=CASTLES[a.to].name+'之役 · '+(win?'攻方取城':field?'城防堅守':'野戰退軍');
 const report={title,lines,win,turn:s.turn,attacker:owner,defender:former,from:a.from,to:a.to,attackerLost:dead,defenderLost:defendersLost,fieldWon:field,role:owner===HERO?'attack':former===HERO?'defend':'world'};
 // Preserve the player's battle reports instead of flooding the gallery with distant AI wars.
 if(owner===HERO||former===HERO)reports(s,report);
 logs(s,'battle',title,FACTIONS[owner].name+' → '+FACTIONS[former].name+'；'+(win?'領地易主':'守方保有城池')+'。'+(joined.length?'轉仕：'+joined.join('、')+'。':''));
 return report;
}
function govern(s,a){
 const c=s.castles[a.castle],p=POLICIES[a.policy],stat=OFFICERS[a.officer]?.stats.admin??55;
 s.gold-=p.gold;s.food-=p.food;let detail='';
 if(a.officer)s.officers[a.officer].used=true;
 switch(a.policy){
 case 'farm':c.farm++;{const g=30+Math.floor(stat*.6);s.food+=g;detail='農業升至 '+c.farm+' 級，補入 '+g+' 糧。';}break;
 case 'market':c.market++;{const sales=int(stat*.19);s.gold+=sales;detail='商業升至 '+c.market+' 級，市券回收 '+sales+' 金。';}break;
 case 'fortify':{const a=c.wall;c.wall=clamp(a+12+Math.floor(stat*.12),0,100);c.order=Math.min(100,c.order+2);detail='城防 '+a+' → '+c.wall+'，治安略升。';}break;
 case 'recruit':{const before=c.troops;c.troops=Math.min(6000,c.troops+125+Math.floor(stat*.9+c.order*.65));c.order=Math.max(0,c.order-5);detail='駐兵 +'+(c.troops-before)+'，治安 −5。';}break;
 case 'patrol':{const before=c.order;c.order=clamp(c.order+9+Math.floor(stat*.12),0,100);detail='治安 '+before+' → '+c.order+'。';}break;
 }logs(s,'govern',CASTLES[a.castle].name+' · '+p.name,(OFFICERS[a.officer]?.name||'城代')+'主持，支金 '+p.gold+'、糧 '+p.food+'。'+detail);
}
function eventEffect(s,choice){
 const ev=s.event,ls=lands(s),home=s.castles[ls.includes('komaki')?'komaki':ls[0]],q=ev.choices.find(x=>x.id===choice);
 const [g,f]=fees[choice]||[0,0];s.gold-=g;s.food-=f;
 const order=(c,n)=>{c.order=clamp(c.order+n,0,100)};const plus=(c,k,v,cap)=>{c[k]=Math.min(cap,c[k]+v)};
 switch(choice){
 case'relief':ls.forEach(id=>order(s.castles[id],8));break;
 case'reserve':s.food+=50;ls.forEach(id=>order(s.castles[id],-3));break;
 case'buy':s.food+=160;break;case'toll':s.gold+=75;order(home,-3);break;
 case'train':plus(home,'troops',190,6000);break;case'repair':plus(home,'wall',7,100);order(home,3);break;
 case'ferry':s.ferryUntil=s.turn+1;break;case'levy':plus(home,'wall',8,100);order(home,-3);break;
 case'store':s.food+=125;break;case'fair':s.gold+=85;ls.forEach(id=>order(s.castles[id],3));break;
 case'shelter':plus(home,'farm',1,10);order(home,4);break;case'enlist':plus(home,'troops',85,6000);order(home,-2);break;
 case'host':for(const t of vals(s.treaties))if(t.until>=s.turn)t.until++;break;case'ink':s.gold+=20;order(home,3);break;
 case'stone':plus(home,'wall',11,100);break;case'stall':plus(home,'market',1,10);break;
 }
 logs(s,'event',ev.title+' · '+q.label,q.hint+'。');s.event=null;
}
function npcTurn(s,f){
 const own=lands(s,f);if(!own.length)return;
 const bank=s.npc[f],hard=s.difficulty==='hard';
 const h=own.reduce((i,j)=>s.castles[i].troops>s.castles[j].troops?i:j);
 const c=s.castles[h],slow=['saito','matsudaira','imagawa','azai'].includes(f),early=s.turn<=(hard?2:3);
 // Defensive postures invest before fighting; diplomacy-minded houses seek a mutual border ceasefire.
 const targets=own.flatMap(from=>neighbors(from).filter(to=>s.castles[to].owner!==f&&!freeTreaty(s,f,s.castles[to].owner)).map(to=>({from,to})));
 if(f==='azai'&&s.turn%5===0){
  const peer=targets.map(x=>s.castles[x.to].owner).find(k=>k!==HERO);
  if(peer){s.npcDeals[edge(f,peer)]={kind:'truce',until:s.turn+2};logs(s,'diplomacy','近江來信',FACTIONS[f].name+'與'+FACTIONS[peer].name+'暫息兵戈至第 '+(s.turn+2)+' 月。');}
 }
 const roll=rng(s);let moves=[];
 if(s.turn>=2){for(const {from,to} of targets){
  const home=s.castles[from],target=s.castles[to];if(early&&target.owner===HERO)continue;
  if(early&&target.owner!==HERO&&s.turn%2===1)continue;
  if(freeTreaty(s,f,target.owner))continue;
  const men=Math.floor(home.troops*(hard?.72:.65));if(men<90||home.troops-men<95)continue;
  const lead=lord(s,from,f)||availableOfficers(s,f)[0];
  let troop=f==='takeda'?'horse':f==='oda'?'gun':f==='imagawa'?'bow':'foot';
  if(hard&&CASTLES[to].terrain==='mountain'&&troop==='horse')troop='bow';
  const formation=target.wall>35?'scale':CASTLES[to].terrain==='river'?'wing':'spear';
  const bench=officerIds.filter(id=>id!==lead&&OFFICERS[id].home===from&&s.officers[id].owner===f&&!s.officers[id].used);
  // Cadre rotates each month. Added characters field real combat modifiers without a second free attack.
  const deputy=bench[(s.turn+castleIds.indexOf(from))%bench.length];
  const a={type:'attack',from,to,men,leader:lead,...(deputy?{deputy}:{}),troop,formation};let p;try{p=battlePreview(s,a,f)}catch{continue}
  const rate=hard?Math.min(p.attackPower/p.defensePower,p.siegePower/p.wallPower):p.attackPower/p.defensePower*.55+p.siegePower/p.wallPower*.45;
  if(rate>(slow?1.14:1.02)-(hard?.14:0))moves.push({score:rate+(f==='takeda'&&CASTLES[to].terrain==='plain'?.15:0)+(hard&&target.owner===HERO?.35:0),a});
 }}
 moves.sort((a,b)=>b.score-a.score);
 if(moves.length&&roll<(hard?.62:slow?.26:.40)){settleBattle(s,moves[0].a,f);return;}
 if((f==='saito'||f==='matsudaira')&&bank.gold>=35&&c.wall<70&&s.turn%3===0){bank.gold-=35;c.wall=Math.min(100,c.wall+8);logs(s,'world',FACTIONS[f].name+'修城',CASTLES[h].name+'加築城防。');return;}
 if(f==='imagawa'&&s.turn%3===0&&bank.gold>=40&&c.market<10){c.market++;bank.gold-=40;logs(s,'world','海道開市',CASTLES[h].name+'擴建市集。');return;}
 if(bank.gold>=42&&bank.food>=34){
  // Reinforce exposed frontier in preference to hoarding men in the hinterland.
  const frontier=own.filter(k=>neighbors(k).some(n=>s.castles[n].owner!==f)).sort((i,j)=>s.castles[i].troops-s.castles[j].troops);
  const id=frontier[0]||h,g=s.castles[id];bank.gold-=42;bank.food-=34;g.troops=Math.min(6000,g.troops+(hard?124:73));g.order=Math.min(100,g.order+1);
  if(s.turn%4===0)logs(s,'world',FACTIONS[f].name+'整補',CASTLES[id].name+'補入新兵。');
 }
}
const story=(s,id,title,text)=>{if(!s.milestones.includes(id)){s.milestones.push(id);logs(s,'milestone',title,text);}};
function outcomes(s){
 const n=lands(s).length;
 if(!n){if(s.status!=='lost')logs(s,'story','落城 · 梅紋仍在','梅家失去最後一城。梅一刀護送殘部退去，本次戰役落幕。');s.status='lost';s.event=null;return;}
 if(n>=2)story(s,'foothold','壹 · 梅旗立足','兩座城相望，可以調兵輪替，不必讓後方空虛。');
 if(n>=4)story(s,'expansion','貳 · 四方有聲','本家已有四城。外交使者開始重新衡量梅家的分量。');
 if(s.castles.inabayama.owner===HERO&&n>=7&&s.turn>=12&&!s.milestones.includes('mandate')){
 story(s,'mandate','參 · 美濃評定','諸將在稻葉山集結，七城以上承認梅家為盟主。');s.status='won';s.event=null;
 }}
const eventsForMonth=['granary','refugees','drill','merchant','engineers','river','refugees','envoy','harvest','harvest','envoy','granary'];
function monthEnd(s){
 for(const f of [HERO,...rivalIds]){
 const o=lands(s,f);if(!o.length)continue;const v=economy(s,f),w=wallet(s,f),short=w.food+v.food<0;
 w.gold=Math.min(1e8,w.gold+v.gold);w.food=clamp(w.food+v.food,0,1e8);
 for(const id of o){const c=s.castles[id];c.order=clamp(c.order+(short?-6:1),0,100);if(short)c.troops=Math.max(1,Math.floor(c.troops*.92));}
 if(f===HERO)logs(s,'economy','月結 · 兵糧出納','金 +'+v.gold+'；產糧 '+v.produced+'、駐軍耗糧 '+v.upkeep+'、盟約貿易 '+v.trade+'；糧淨額 '+(v.food>=0?'+':'')+v.food+'。'+(short?'缺糧，部隊流失、治安下降。':''));
 }
 for(const f of rivalIds){if(s.status==='lost')break;npcTurn(s,f);if(!lands(s).length)outcomes(s);}
 if(s.status==='lost')return;
 s.turn++;s.ap=3;for(const x of vals(s.officers))x.used=false;
 s.weather=choiceWeather(s,calendar(s).month);
 for(const [k,t] of entries(s.treaties))if(t.until<s.turn){delete s.treaties[k];logs(s,'diplomacy','盟書期滿',FACTIONS[k].name+'的條約告終，可重新遣使。');}
 for(const [k,t] of entries(s.npcDeals))if(t.until<s.turn)delete s.npcDeals[k];
 if(s.turn%2===0){const m=calendar(s).month;const id=s.turn%4===0?keys(EVENTS)[Math.floor(s.turn/4-1)%keys(EVENTS).length]:eventsForMonth[m-1];s.event=clone(EVENTS[id]);}
 outcomes(s);
}
export function apply(state,action){
 const price=inspect(state,action),s=clone(state),a=action;
 if(cityActions.includes(a.type))s.ap-=price.costAP??1;
 switch(a.type){
 case 'govern':govern(s,a);break;
 case 'transfer':s.castles[a.from].troops-=a.men;s.castles[a.to].troops+=a.men;s.food-=price.costFood;logs(s,'march','友軍調防',CASTLES[a.from].name+' → '+CASTLES[a.to].name+'，'+a.men+' 兵移駐，耗糧 '+price.costFood+'。');break;
 case 'attack':settleBattle(s,a);s.officers[a.leader].used=true;if(a.deputy)s.officers[a.deputy].used=true;break;
 case 'diplomacy':{const f=a.faction,t=DIPLOMACY[a.kind];s.gold-=t.gold;s.treaties[f]={kind:a.kind,until:s.turn+t.duration-1};s.standing[f]=Math.min(100,s.standing[f]+10);logs(s,'diplomacy',FACTIONS[f].name+' · '+t.name,'付出 '+t.gold+' 金；有效至第 '+s.treaties[f].until+' 月。'+(a.kind==='alliance'?'兩家通商，每月額外取得金、糧各 18。':'雙方暫不交戰。'));break;}
 case 'event':eventEffect(s,a.choice);break;
 case 'end':monthEnd(s);return s;
 case 'continue':s.status='free';logs(s,'story','終章後 · 自由經營','家臣留任，資源與軍勢保留。戰國的路尚未走盡。');break;
 }
 outcomes(s);return s;
}
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const exact=(x,ks)=>plain(x)&&keys(x).length===ks.length&&ks.every(k=>has(x,k));
const number=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const clean=(v,n)=>typeof v==='string'&&v.length<=n&&!/[<>\u0000-\u0008\u000e-\u001f]/.test(v);
const miss=m=>fail('存檔格式不符：'+m);
export function validate(s) {
 if(!exact(s,['version','seed','rng','difficulty','turn','ap','gold','food','castleSeed','weather','castles','officers','treaties','npcDeals','npc','log','reports','event','milestones','status','ferryUntil','standing'])||s.version!==1||s.castleSeed!=='owari')miss('版本或欄位');
 if(!number(s.seed,0,0xffffffff)||!number(s.rng,0,0xffffffff)||!number(s.turn,1,1e7)||!number(s.ap,0,3)||!['standard','hard'].includes(s.difficulty)||!['playing','won','free','lost'].includes(s.status)||!['晴','雨','雪'].includes(s.weather))miss('戰役資料');
 if(!number(s.gold,0,1e9)||!number(s.food,0,1e9)||!number(s.ferryUntil,0,s.turn+1))miss('家計');
 if(!exact(s.castles,castleIds)||!exact(s.officers,officerIds)||!exact(s.npc,rivalIds)||!exact(s.standing,rivalIds))miss('名冊不完整');
 for(const c of vals(s.castles)){
 if(!exact(c,['owner','troops','order','wall','farm','market'])||!has(FACTIONS,c.owner)||!number(c.troops,0,6000)||!number(c.order,0,100)||!number(c.wall,0,100)||!number(c.farm,1,10)||!number(c.market,1,10))miss('城邑');
 }
 for(const o of vals(s.officers))if(!exact(o,['owner','used'])||!has(FACTIONS,o.owner)||typeof o.used!=='boolean')miss('武將任職');
 if(s.officers[HERO].owner!==HERO)miss('梅一刀不得轉仕');
 for(const f of rivalIds){if(!exact(s.npc[f],['gold','food'])||!number(s.npc[f].gold,0,1e9)||!number(s.npc[f].food,0,1e9)||!number(s.standing[f],0,100))miss('其他勢力');}
 if(!plain(s.treaties)||keys(s.treaties).length>rivalIds.length||!plain(s.npcDeals)||keys(s.npcDeals).length>21)miss('通商盟書');
 const vt=t=>exact(t,['kind','until'])&&has(DIPLOMACY,t.kind)&&number(t.until,s.turn,s.turn+99);
 for(const [f,t] of entries(s.treaties))if(!rivalIds.includes(f)||!vt(t))miss('盟期');
 for(const [k,t] of entries(s.npcDeals)){const [a,b,...r]=k.split(':');if(r.length||!rivalIds.includes(a)||!rivalIds.includes(b)||a>=b||!vt(t))miss('使節盟書');}
 const ms=['foothold','expansion','mandate'];if(!Array.isArray(s.milestones)||s.milestones.length>3||s.milestones.some((k,i)=>k!==ms[i]))miss('里程碑');
 if((s.status==='lost')!==(!lands(s).length))miss('戰役結局');
 if(['won','free'].includes(s.status)&&!s.milestones.includes('mandate')||s.status==='playing'&&s.milestones.includes('mandate'))miss('自由經營旗標');
 if(s.status==='won'&&(s.turn<12||s.castles.inabayama.owner!==HERO||lands(s).length<7))miss('未達勝利條件');
 if(s.event!==null){
 if(!has(EVENTS,s.event?.id)||!exact(s.event,['id','title','text','choices']))miss('當月事件');
 const tpl=EVENTS[s.event.id];if(s.event.title!==tpl.title||s.event.text!==tpl.text||!Array.isArray(s.event.choices)||s.event.choices.length!==tpl.choices.length||s.event.choices.some((c,i)=>!exact(c,['id','label','hint'])||['id','label','hint'].some(k=>c[k]!==tpl.choices[i][k])))miss('事件選項');
 }
 if(!Array.isArray(s.log)||s.log.length>100||s.log.some(l=>!exact(l,['turn','kind','title','text'])||!number(l.turn,1,s.turn)||!['story','battle','world','economy','diplomacy','govern','event','march','milestone'].includes(l.kind)||!clean(l.title,120)||!clean(l.text,800)))miss('年表');
 if(!Array.isArray(s.reports)||s.reports.length>40)miss('戰報列數');
 for(const r of s.reports){
 if(!exact(r,['title','lines','win','turn','attacker','defender','from','to','attackerLost','defenderLost','fieldWon','role'])||!clean(r.title,120)||!Array.isArray(r.lines)||r.lines.length>22||r.lines.some(x=>!clean(x,600))||!number(r.turn,1,s.turn)||!['win','fieldWon'].every(k=>typeof r[k]==='boolean')||!['attacker','defender'].every(k=>has(FACTIONS,r[k]))||!['from','to'].every(k=>has(CASTLES,r[k]))||!['attackerLost','defenderLost'].every(k=>number(r[k],0,6000))||!['attack','defend','world'].includes(r.role))miss('戰報行文');
 }return true;
}
export function exportSave(s){validate(s);return JSON.stringify(s,null,2);}
export function importSave(text){
 if(typeof text!=='string'||text.length>1e6)miss('不是文字或超過 1 MB');let s;try{s=JSON.parse(text)}catch{miss('JSON 不能解析');}
 if(s?.version===1&&exact(s.officers,CORE_ROSTER_IDS)&&plain(s.castles)){
  const entered={};for(const id of officerIds){
   if(Object.hasOwn(s.officers,id)){entered[id]=s.officers[id];continue;}
   const home=OFFICERS[id].home,owner=s.castles[home]?.owner;
   const newThisMonth=Array.isArray(s.reports)&&s.reports.some(r=>r?.turn===s.turn&&r.win&&r.to===home&&r.attacker===owner);
   entered[id]={owner,used:!!newThisMonth};
  }
  s.officers=entered; // Unreleased 12-officer playtest saves map new retainers to each castle's current owner.
 }
 validate(s);return s;
}
