/** Independent legal-input campaign policy. No internal engine calls, imported saves, state edits or RNG reads. */
import * as E from '../engine.js';
const ids=x=>Object.keys(x);const end={type:'end'};
const chooseEvent=(s,style)=>{const legal=s.event.choices.map(c=>({type:'event',choice:c.id})).filter(a=>E.preview(s,a).ok);if(!legal.length)throw Error('Softlock '+JSON.stringify(s.event));return legal[style==='passive'?legal.length-1:s.turn%legal.length]};
export function choose(s,style='expansion'){
 if(s.status==='lost'||s.status==='free')return null;if(s.status==='won')return {type:'continue'};
 if(s.event)return chooseEvent(s,style);if(style==='passive'||!s.ap)return end;
 if(style==='reckless'){
  let best=Infinity,option=end;
  for(const from of E.lands(s))for(const to of E.neighbors(from))for(const leader of E.availableOfficers(s))for(const troop of ids(E.TROOPS)){
   for(const men of [190,290,380,480,Math.floor((s.castles[from].troops-51)/10)*10]){
    const q={type:'attack',from,to,leader,troop,formation:'spear',men},p=E.preview(s,q);if(!p.ok)continue;
    const score=p.fieldOdds*.25+p.siegeOdds*.75-men/60;if(score<best){best=score;option=q}
   }
  }return option;
 }
 const owned=E.lands(s),front=owned.filter(k=>E.neighbors(k).some(n=>!owned.includes(n))),pool=[];
 const add=(a,score)=>{if(E.preview(s,a).ok)pool.push({a,score})};
 const available=E.availableOfficers(s).sort((a,b)=>E.OFFICERS[b].stats.lead-E.OFFICERS[a].stats.lead),[leader,deputy]=available;
 for(const from of front)for(const to of E.neighbors(from).filter(x=>!owned.includes(x))){
  const men=Math.floor((s.castles[from].troops-55)/10)*10;if(men<80||!leader)continue;
  for(const troop of ids(E.TROOPS))for(const formation of ids(E.FORMATIONS)){
   const act={type:'attack',from,to,leader,...(deputy?{deputy}:{}),troop,formation,men},p=E.preview(s,act);
   if(!p.ok)continue;const prob=p.fieldOdds*p.siegeOdds/100;if(prob<80)continue;
   const reward=200+prob+Math.min(60,men/80)+(to==='inabayama'?45:0)+Math.min(12,Math.min(p.attackPower/p.defensePower,p.siegePower/p.wallPower)*3)-p.costFood/130;
   pool.push({a:act,score:reward});
  }
 }
 for(const from of owned){if(s.castles[from].troops<=255)continue;const men=Math.floor((s.castles[from].troops-110)/10)*10;
  for(const to of E.neighbors(from).filter(t=>front.includes(t))){if(front.includes(from)&&s.castles[from].troops<=s.castles[to].troops*1.2)continue;add({type:'transfer',from,to,men},110+(front.includes(from)?-30:2)+Math.min(20,men/90));}
 }
 for(const castle of front){const t=s.castles[castle].troops;
  add({type:'govern',castle,policy:'recruit'},125-Math.min(85,t/25)+(E.neighbors(castle).includes('inabayama')?9:0));
  add({type:'govern',castle,policy:'farm'},26+Math.max(0,300-s.food)/7-s.castles[castle].farm);
  add({type:'govern',castle,policy:'patrol'},s.castles[castle].order<35?110:5);
 }
 if(owned.length>0)add({type:'govern',castle:owned[0],policy:'market'},16-s.castles[owned[0]].market);
 pool.sort((a,b)=>b.score-a.score);return pool[0]?.a||end;
}
export function play(seed,difficulty='standard',style='expansion',limit=65){
 let s=E.newGame({seed,difficulty}),start=s;const actions=[],counts={},events=new Set();let preTerminal=null;
 while(s.turn<=limit&&actions.length<500&&s.status==='playing'){
 const a=choose(s,style);if(!a)break;if(s.event)events.add(s.event.id);counts[a.type]=(counts[a.type]||0)+1;
 const next=E.apply(s,a);actions.push(a);if(next.status!==s.status)preTerminal=s;s=next;
 }
 return {seed,difficulty,style,start,final:s,preTerminal,actions,counts,events:[...events]};
}
if(process.argv[1]?.endsWith('play-qa-campaign.mjs')){
 for(const style of ['expansion','reckless','passive'])for(const seed of [1560,601,1,2,3,4,5,6]){const r=play(seed,style==='expansion'?'standard':'hard',style,70);console.log(JSON.stringify({style,seed,turn:r.final.turn,ending:r.final.status,castles:E.lands(r.final).length,actions:r.counts,events:r.events.length}));}
}
