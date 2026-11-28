// Original player-operated grid battlefield. Every order is validated and resolved by battlefield-engine.js.
import * as B from './battlefield-engine.js';
const q=(root,x)=>root.querySelector(x);
const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const P='bf-';
const pt=(x,y)=>({x,y}), loc=p=>String.fromCharCode(65+p.x)+(p.y+1);
const live=u=>u&&u.hp>0&&u.morale>0;
const glyph={
 infantry:'<path d="m5 20 14-15m-1 1 4-4-1 6-4-1m-11 11 3 3M4 20l1 1M12 8l-5-3-3 5 4 3"/>',
 archer:'<path d="M5 4c9 2 14 7 15 15L5 4zm0 0 3 13 12 2M4 21 18 7m-5-2 7-.5-.5 7"/>',
 cavalry:'<path d="m4 20 1-3 4-2 1-5 5-7 4 4-1 5 2 3-2 2-4-2-1 5zM15 8h2M8 17l2 3"/>',
 guard:'<path d="M12 2 4 6v6c0 6 5 8 8 10 3-2 8-4 8-10V6zm-3 9 2 3 5-6"/>',
 sword:'<path d="m3 21 4-4m-3-3 5 5M7 16 20 3l1 6L10 19M3 4l7 5m5 4 5 6m1 2-3-3"/>',
 move:'<path d="M12 3v18M3 12h18m-12-6 3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
 end:'<path d="M4 13h14m-6-6 6 6-6 6M18 6h3v14h-3"/>',
 exit:'<path d="M20 12H4m6-6-6 6 6 6M15 4h5v4m-5 12h5v-4"/>',
 flag:'<path d="M6 21V4m0 1c4-4 8 3 14-1v10c-6 4-10-3-14 1"/>',
 gate:'<path d="M2 8h20l-4-2-2-3h-8L6 6zm3 2v10m14-10v10M3 20h5v-8h8v8h5m-9-7v6"/>',
 hills:'<path d="m2 20 7-13 5 8 4-7 4 12M7 12l2 1 2-1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-11v1"/>'
};
function ico(i){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyph[i]??glyph.flag)+'</svg>'}
// Original tiny woodblock-style silhouettes. On a phone the player reads posture/weapon
// before seeing the rail labels: spear reaches up, bow extends wide, and cavalry mounts.
const silhouettes={
 infantry:'<path d="M10 37 12 25 19 20l8 0 8 6-2 4-2-4-4 1 2 12h-5l-3-8-2 8h-5l1-12-2 1-2 10Z" fill="#1d2421" stroke="#19221d" stroke-width="2"/><path d="m12 20 4-5 2-5 8 0 2 5 4 4-5 3-9-1Z" fill="currentColor" stroke="#15231e" stroke-width="2"/><path d="m18 14 8 0 0 5-5 2-2-1Z" fill="#efd0a0"/><path d="m17 14-3-3 5 2 2-6 2 5 6-3-4 5m-9 12 9-2m-9 5 9-2m-10 5 11-2" stroke="currentColor" stroke-width="2" fill="none"/><path d="m28 37 8-29" stroke="#edcb8d" stroke-width="2"/><path d="m33 12 4-9 1 9-3 2Z" fill="#f9efcb"/><path d="M30 24h4l-1 4h-3z" fill="#ffe2af"/><path d="M12 35h6m6 0h5" stroke="#c09e73"/>',
 archer:'<path d="m18 37 0-8 2-7 7-3 5 5 5 0 0 3-10 1 3 10h-5l-2-7-2 7Z" fill="#1c2522" stroke="#1b231d" stroke-width="2"/><path d="M19 13l5-5 7 2 3 5-3 1-1 4-5 2-3-4Z" fill="currentColor" stroke="#17241f" stroke-width="2"/><path d="M24 14h7l-1 5-4 2-2-3Z" fill="#efd0a0"/><path d="m19 22-6 2-6-1-1 3 9 2 8-3" fill="#e5c391" stroke="#34302a" stroke-width="1.1"/><path d="M37 7c-6 8-4 21 1 30M37 7l-5 17 6 13" fill="none" stroke="#f5d593" stroke-width="2"/><path d="m6 25 36-2-5-2m-10-13-3-2-3 3" fill="none" stroke="#fcf2cd" stroke-width="1.3"/><path d="M19 25l-6-13m3 7-4-7m4 2-4-3" fill="none" stroke="#bd976a"/><path d="m20 27 7-1m-8 4 6-1" stroke="currentColor" stroke-width="2"/>',
 cavalry:'<path d="M3 28l4-6 10-1 7 3 8-5 2-9 5 5 6 4-2 6-6 0-4 6-2 9-3 0 1-9-9-1-6 4-1 5h-4l1-8-3 1-4 5-1-3z" fill="#302b25" stroke="#18211d" stroke-width="1.5"/><path d="M5 26l5-3 12 4 9-3m2 0 4 1 5-3m-7-4 4 1M16 28l8-1 3 3m-13 4-3 4" stroke="#a37c53" stroke-width="2" fill="none"/><path d="m16 23 2-10 7-3 4 3 1 6-4 5-3-3-3 4Z" fill="currentColor" stroke="#18231e" stroke-width="1.5"/><path d="m19 9 4-5 5 1 3 6-4 1-6-1Z" fill="currentColor" stroke="#18231e" stroke-width="1.5"/><path d="M23 10h5v4l-4 2-1-2" fill="#eed2a2"/><path d="m18 30 7-4 3-3 2-5 7 0" stroke="#e9c28c" stroke-width="1.4" fill="none"/><path d="M24 27 31 5m-2 4 3-7 1 6-3 4" fill="#eee1b9" stroke="#eee1b9" stroke-width="1.2"/><circle cx="39" cy="18" r="1" fill="#e7bd91"/>'
};
function sprite(kind){return '<svg viewBox="0 0 48 43" aria-hidden="true">'+(silhouettes[kind]??silhouettes.infantry)+'</svg>'}
const hues={plain:'#93865f',forest:'#56664a',hill:'#897458',river:'#577471',bridge:'#728578',wall:'#666254',gate:'#7c5d4e',keep:'#a07b59'};
const roundName=n=>String(n).padStart(2,'0');
const W=800,H=600;
function noise(a,b=0){const z=Math.sin(a*48.29+b*12.14)*5063.24;return z-Math.floor(z)}
const tree=(x,y,h)=>'<path d="M'+x+' '+(y-h)+'l'+(h*.38)+' '+(h*.7)+'h-'+(h*.17)+'l'+(h*.23)+' '+(h*.23)+'h-'+(h*.37)+'v5h-4v-5h-'+(h*.37)+'l'+(h*.23)+' -'+(h*.23)+'h-'+(h*.17)+'Z" fill="#364d3b" stroke="#3b4933" stroke-width=".8"/>';
function terrainDecor(t,x,y){
 const seed=x+y*B.BOARD.width, base=(fn)=>Array.from({length:9},(_,i)=>fn(i)).join('');
 switch(t.id){
 case 'forest':return base(i=>tree((8+i%3*29+noise(seed,i)*10).toFixed(1),18+Math.floor(i/3)*28+Math.floor(noise(seed+7,i)*9),16+Math.floor(noise(seed+11,i)*19)));
 case 'hill':return '<path d="M2 81Q17 62 26 65Q40 33 70 22Q87 36 97 66Q80 77 68 72Q28 94 2 81Z" fill="#a28e67" stroke="#625744" stroke-width="1.4"/><path d="M12 80Q40 74 40 65Q60 49 70 32M26 84Q56 73 66 60M68 27Q67 38 88 54M63 34L54 43 44 46M18 73l8 1 17-15" fill="none" stroke="#6d5e44" stroke-width="1.2" opacity=".78"/>'+base(i=>'<path d="M'+(i*11+8)+' '+(77+Math.floor(noise(seed,i)*19))+'l3 -3 2 1" fill="none" stroke="#64583f" opacity=".68"/>');
 case 'river':case 'bridge':return '<path d="M0 0H100V100H0Z" fill="#5c827c"/><path d="M0 4Q25 32 10 49T20 100H0zm100-4Q76 14 90 54T84 100h16z" fill="#8b8868"/><path d="M12 0Q40 34 24 59T32 100M79 0Q60 19 78 55T69 100" stroke="#acbda3" stroke-width="2.1" fill="none" opacity=".45"/>'+base(i=>'<path d="M'+(28+noise(seed,i)*39).toFixed(1)+' '+(i*11+8)+'h'+(3+noise(seed+3,i)*13).toFixed(1)+'" stroke="#b8c4aa" opacity=".32"/>')+(t.id==='bridge'?'<path d="M-4 33 103 38 103 69-4 63Z" fill="#aa8254" stroke="#594134" stroke-width="3"/><path d="M0 41 100 46M0 55 100 61M7 35v28m13-27v29m13-28v28m13-27v27m13-27v27m13-26v27m13-26v27m9-26v27" fill="none" stroke="#624832" stroke-width="1.4"/>':'');
 case 'wall':return '<path d="M7 0H88V100H7Z" fill="#756c56" stroke="#483f37" stroke-width="4"/><path d="M12 0h17v11h9V2h15v9h9V2h14v9h7v86H12Z" fill="#aca089" stroke="#594d42" stroke-width="3"/><path d="M13 28h69m-69 16h69M13 60h69m-69 16h69M26 11v17m17 0v16M25 44v16m18 0v16m19 0v18m1-66v16M66 44v16M58 12v16" fill="none" stroke="#6f6455" stroke-width="1.8"/><path d="M37 95h20V14H37Z" fill="#65534b" opacity=".31"/>';
 case 'gate':return '<path d="M0 0h100v100H0z" fill="#655546"/><path d="M6 69h88v22H6z" fill="#aa8e68"/><path d="M12 23h76v63H12z" fill="#92816e" stroke="#45372c" stroke-width="4"/><path d="M31 35h38v50H31z" fill="#6d4233" stroke="#493327" stroke-width="2"/><path d="M30 39h40m-22-1v47m0-20h7" stroke="#ccb080" stroke-width="2"/><path d="M10 27 21 9h57l12 18-7 7H17Z" fill="#495852" stroke="#302d29" stroke-width="3"/><path d="M15 27h70M31 14l-8 14m22-14-3 14m14-14 4 14m14-14 6 14" fill="none" stroke="#839086" stroke-width="1.2"/>';
 case 'keep':return '<path d="M7 16h85v72H7z" fill="#b3996b" stroke="#674d3e" stroke-width="2" stroke-dasharray="4 3"/><path d="M16 72h68l9 10H7Zm2-18 16-14h29l17 14zm5-18 14-12h25l14 12zm10-16L49 5l19 15Z" fill="#53564b" stroke="#39372c" stroke-width="2"/><path d="M30 56h40v15H30zm6-20h28v5H36zm4-17h18v6H40z" fill="#cab998"/><path d="M49 3V0m4 1h15v5H53" stroke="#753c36" fill="#9b5447"/>';
 default:return base(i=>{let px=4+noise(seed,i)*92,py=3+noise(seed+9,i)*94;return '<path d="M'+px.toFixed(1)+' '+py.toFixed(1)+'q3 -3 7 -1m-3 4 4 -1" stroke="#555e3a" stroke-width="1" fill="none" opacity=".42"/>'})+(y===2||y===5?'<path d="M-4 56Q36 40 104 55" fill="none" stroke="#c6af7e" stroke-width="14" opacity=".45"/>':'');
 }
}
function boardArt(){
 let s='';
 for(let y=0;y<B.BOARD.height;y++)for(let x=0;x<B.BOARD.width;x++){
  let t=B.terrainAt(x,y);s+='<svg x="'+(x*100)+'" y="'+(y*100)+'" width="100" height="100" viewBox="0 0 100 100" overflow="hidden"><rect width="100" height="100" fill="'+hues[t.id]+'"/><rect width="100" height="100" fill="url(#bf-grass)" opacity=".68"/>'+terrainDecor(t,x,y)+'</svg>';
 }
 return '<svg class="bf-land" role="presentation" aria-hidden="true" viewBox="0 0 '+W+' '+H+'"><defs><pattern id="bf-grass" width="23" height="17" patternUnits="userSpaceOnUse"><path d="m2 11 2-1m11-6 2 1m-3 9 1 .3m-8-5 0 1m16-6-1 1" stroke="#292d23" stroke-width="1" opacity=".49"/><path d="m1 8 2-2m5 8 3-1m10-5 2 2m-12-5 3 1" stroke="#fff2cb" stroke-width="1" opacity=".41"/></pattern></defs>'+s+'<rect width="800" height="600" fill="none" stroke="#3a392e" stroke-width="5"/></svg>';
}
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
const fnButton=(action,label,icon='',cls='')=>'<button type="button" data-bf-act="'+action+'" class="bf-button '+cls+'">'+(icon?ico(icon):'')+'<span>'+esc(label)+'</span></button>';
const at=(u)=>((u.y*B.BOARD.width)+u.x);
const idTile=(x,y)=>x+','+y;
const typeName=u=>B.UNIT_TYPES[u.kind]?.name??u.kind;
const sideName=u=>u.side==='player'?'梅家':'敵陣';
export function mountBattlefield({host,onExit,seed=1560,difficulty='standard'}={}){
 if(!host)throw Error('Battlefield requires a host');
 let state,selected,mode,order,busy,disposed=false,run=0,hover=0;
 const options=()=>selected?B.options(state,selected):{move:[],attack:[],guard:false};
 function reset(){state=B.newBattle({seed,difficulty});selected=null;mode=null;order=null;busy=false;run++}
 reset();
 host.innerHTML='<section class="bf-game" aria-label="可操作戰場"><header class="bf-top"><div class="bf-top-left">'+fnButton('exit','離場','exit','bf-exit')+'<div><span class="bf-eyebrow">SENGOKU &nbsp;/&nbsp; THE GATE AT DAWN</span><h1>破曉攻城</h1></div></div><div class="bf-roundbox"><span>回合</span><strong data-bf-round></strong></div></header>'+
 '<div class="bf-field"><div class="bf-brief"><div><span class="bf-eyebrow">BATTLE ORDER &nbsp;01</span><p data-bf-objective></p></div><div class="bf-brief-counter" data-bf-gate></div></div>'+
 '<div class="bf-battledeck"><aside class="bf-roster" aria-label="梅家軍勢"><div class="bf-commander"><img src="./assets/portraits/mei.webp" alt=""><div><span class="bf-eyebrow">FOREMOST</span><strong>梅一刀</strong><span>梅家本陣</span></div></div><div data-bf-roster></div><div class="bf-hint"><b>作戰手記</b><p>先選己方部隊，再選藍色移動格或紅框攻擊目標。確認後執行；敵軍在回合結束後應戰。</p><p class="bf-keyhelp">方向鍵移游標，Enter 選取。M 移動、A 攻擊、G 防守、Esc 取消。</p></div></aside>'+
 '<div class="bf-stage"><div class="bf-stagecap"><span>松風隘口</span><span data-bf-stage-status>可下令</span></div><div class="bf-board" role="group" aria-label="松風隘口戰場，八欄六列">'+boardArt()+'<div class="bf-tiles">'+Array.from({length:B.BOARD.height*B.BOARD.width},(_,i)=>{let x=i%B.BOARD.width,y=Math.floor(i/B.BOARD.width);return '<button type="button" tabindex="'+(i===0?'0':'-1')+'" data-bf-tile="'+idTile(x,y)+'" class="bf-tile"><span class="bf-tilemark"></span></button>'}).join('')+'</div><div class="bf-piece-layer" aria-hidden="true"></div><div class="bf-fx-layer" aria-hidden="true"></div><div class="bf-result" hidden></div></div><div class="bf-legend"><span><i class="bf-blue"></i>梅家盾牌</span><span><i class="bf-red"></i>敵軍尖旗</span><span><i class="bf-step"></i>可移動</span><span><i class="bf-target"></i>可攻擊</span><span class="bf-fort">'+ico('gate')+'本丸</span></div></div>'+
 '<aside class="bf-command" aria-label="部隊和軍令"><div class="bf-inspect" data-bf-inspect></div><div class="bf-orders"><div class="bf-orderbuttons">'+fnButton('move','移動','move')+fnButton('attack','攻擊','sword')+fnButton('guard','防守','guard')+'</div><div class="bf-confirm" data-bf-confirm hidden></div><div class="bf-command-actions">'+fnButton('end','結束回合','end','bf-main')+fnButton('retry','重開','flag','bf-retry')+'</div></div></aside></div>'+
 '<footer class="bf-ops"><div class="bf-frontline"><span class="bf-eyebrow">FRONTLINE REPORT</span><p data-bf-status role="status" aria-live="polite"></p></div><details class="bf-history"><summary>展開戰場記錄</summary><ol data-bf-event-log></ol></details></footer></div></section>';
 const g=q(host,'.bf-game'),tiles=[...g.querySelectorAll('[data-bf-tile]')],pieceLayer=q(g,'.bf-piece-layer'),fx=q(g,'.bf-fx-layer');
 const setStatus=t=>q(g,'[data-bf-status]').textContent=t;
 const pieces=new Map();
 const pos=(n,x,y)=>{n.style.setProperty('--x',x);n.style.setProperty('--y',y)};
 function place(u){
  let n=pieces.get(u.id);
  if(!n){n=document.createElement('span');n.className='bf-piece bf-'+u.side;n.dataset.bfPiece=u.id;n.innerHTML='<span class="bf-banner">'+sprite(u.kind)+'</span><span class="bf-piecename"></span><span class="bf-piecehp"></span>';pieceLayer.append(n);pieces.set(u.id,n);pos(n,u.x,u.y)}
  n.classList.toggle('bf-selected-piece',selected===u.id);n.classList.toggle('bf-defending',!!u.guard);
  q(n,'.bf-piecename').textContent=u.name;
  q(n,'.bf-piecehp').style.setProperty('--hp',Math.max(0,u.hp/u.maxHp*100)+'%');pos(n,u.x,u.y);return n;
 }
 function piecesDraw(){
  const alive=new Set(state.units.filter(live).map(u=>u.id));
  for(const [id,n] of pieces)if(!alive.has(id)){n.remove();pieces.delete(id)}
  for(const u of state.units.filter(live))place(u);
 }
 const find=(x,y)=>state.units.find(u=>live(u)&&u.x===x&&u.y===y);
 const gate=()=>state.gate;
 const atGate=(x,y)=>x===gate().x&&y===gate().y;
 const active=()=>state.units.find(u=>live(u)&&u.id===selected);
 function clear(){order=null;mode=null}
 function focus(i){const x=Math.max(0,Math.min(tiles.length-1,i));tiles[hover].tabIndex=-1;hover=x;tiles[hover].tabIndex=0;tiles[hover].focus({preventScroll:true})}
 function sayPreview(p){setStatus(p.ok?'等待確認。你仍可更改或取消軍令。':(p.reason??'此地目前無法下令。'))}
 function draw(){
  if(disposed)return;
  let u=active();if(!u){selected=null;clear()}
  const legal=options(), end=state.status!=='playing', lock=end||busy;
  q(g,'[data-bf-round]').textContent=roundName(state.round);
  const objective=state.objective;
  q(g,'[data-bf-objective]').textContent='限 '+objective.maxRounds+' 回合。已守 '+objective.hold+'／'+objective.holdRequired+' 回合。守住本丸或擊退所有敵軍。';
  q(g,'[data-bf-gate]').innerHTML=ico('gate')+'<div><small>城門強度</small><b>'+esc(gate().hp?gate().hp+'／'+gate().maxHp:'已破門')+'</b></div>';
  q(g,'[data-bf-stage-status]').textContent=busy?'軍令執行中':end?(state.status==='won'?'攻城成功':'作戰失敗'):'可下令';
  tiles.forEach((n,i)=>{
   const x=i%B.BOARD.width,y=Math.floor(i/B.BOARD.width),t=B.terrainAt(x,y),other=find(x,y);
   const m=!lock&&mode!=='attack'&&legal.move.some(p=>p.x===x&&p.y===y);
   const a=!lock&&mode!=='move'&&legal.attack.some(p=>p.x===x&&p.y===y);
   const marked=order&&(order.type==='move'?order.x===x&&order.y===y:order.type==='attack'?(order.target==='gate'?atGate(x,y):other?.id===order.target):other?.id===order.id);
   n.classList.toggle('bf-canmove',m);
   n.classList.toggle('bf-canattack',a);
   n.classList.toggle('bf-wanted',!!marked);
   n.classList.toggle('bf-lockedtile',t.id==='wall'||t.id==='river');
   n.classList.toggle('bf-capture',x===objective.x&&y===objective.y);
   n.classList.toggle('bf-gateopen',atGate(x,y)&&!gate().hp);
   n.classList.toggle('bf-hasunit',!!other);
   n.classList.toggle('bf-unitfocus',!!other&&other.id===selected);
   n.setAttribute('aria-label',[loc(pt(x,y)),t.name,other&&[sideName(other),other.name,other.hp+' 兵'].join(' '),a&&'可攻擊',m&&'可移動',marked&&'待確認'].filter(Boolean).join('，'));
   n.setAttribute('aria-pressed',other?.id===selected?'true':'false');
   q(n,'.bf-tilemark').textContent=(!other&&(x===objective.x&&y===objective.y))?'本':(!other&&atGate(x,y))?'門':'';
  });
  piecesDraw();
  q(g,'[data-bf-roster]').innerHTML=state.units.filter(x=>x.side==='player').map(v=>'<button type="button" class="bf-unit" data-bf-unit="'+esc(v.id)+'" aria-pressed="'+(selected===v.id)+'" '+(!live(v)||lock?'disabled':'')+'>'+ico(v.kind)+'<span><strong>'+esc(v.name)+'</strong><small>'+esc(live(v)?typeName(v)+' · '+v.hp+' 兵':'已退場')+'</small></span><i class="'+(v.moves||v.acted?'spent':'')+'"></i><i class="'+(v.acted?'spent':'')+'"></i></button>').join('');
  if(u){
    const t=B.terrainAt(u.x,u.y);
    q(g,'[data-bf-inspect]').innerHTML='<div class="bf-inspecthead">'+ico(u.kind)+'<div><span class="bf-eyebrow">'+esc(loc(u)+' · '+t.name)+'</span><h2>'+esc(u.name)+'</h2></div><span class="bf-unit-kind">'+esc(typeName(u))+'</span></div><div class="bf-meters"><div><span>兵力 <b>'+u.hp+'／'+u.maxHp+'</b></span><i style="--fill:'+Math.max(0,100*u.hp/u.maxHp)+'%"></i></div><div><span>士氣 <b>'+u.morale+'</b></span><i style="--fill:'+Math.max(0,Math.min(100,u.morale))+'%"></i></div></div><div class="bf-unit-note">'+(u.moves?'已移動':u.acted?'本回合無法再移動':'可移動')+'　·　'+(u.acted?'已行動':'可攻擊／防守')+'</div>';
  }else q(g,'[data-bf-inspect]').innerHTML='<div class="bf-inspecthead">'+ico('flag')+'<div><span class="bf-eyebrow">SELECT A UNIT</span><h2>選一支部隊</h2></div></div><p class="bf-choose">點軍旗選兵。先打開缺口，再護送部隊到本丸。</p>';
  const btn=(id)=>q(g,'[data-bf-act="'+id+'"]');
  for(const name of ['move','attack','guard']){const available=name==='guard'?legal.guard:legal[name].length;btn(name).disabled=lock||!available;btn(name).setAttribute('aria-pressed',mode===name?'true':'false')}
  btn('end').disabled=lock;
  btn('retry').disabled=busy;
  const pane=q(g,'[data-bf-confirm]');
  if(!order){pane.hidden=true;pane.textContent=''}else{
   const pre=B.preview(state,order);
   const tgt=order.target==='gate'?'城門':state.units.find(v=>v.id===order.target)?.name??'敵軍';
   const instruction=order.type==='move'?'移至 '+loc(order)+' · '+B.terrainAt(order.x,order.y).name+'（耗 '+(pre.cost??legal.move.find(v=>v.x===order.x&&v.y===order.y)?.cost??'?')+' 移動）':order.type==='attack'?'攻擊 '+tgt+(pre.minDamage!=null?' · 預估 '+pre.minDamage+'–'+pre.maxDamage+' 傷害':pre.damage!=null?' · 傷害 '+pre.damage:''):'就地防守 · 降低來襲傷害';
   pane.hidden=false;pane.innerHTML='<p>'+esc(pre.ok?instruction:pre.reason)+'</p><div>'+fnButton('cancel','取消')+fnButton('confirm','確認軍令','flag','bf-main')+'</div>';q(pane,'[data-bf-act=confirm]').disabled=!pre.ok||lock;
  }
  const log=q(g,'[data-bf-event-log]');log.innerHTML=state.log.slice(0,12).map(l=>'<li><small>R'+esc(roundName(l.round))+'</small> '+esc(l.text)+'</li>').join('');
  const result=q(g,'.bf-result');
  result.hidden=!end||busy;
  if(end&&!busy)result.innerHTML='<div class="bf-result-card"><span class="bf-eyebrow">BATTLE RESOLVED</span><h2>'+ (state.status==='won'?'奪下本丸':'軍勢敗退')+'</h2><p>'+esc(state.log[0]?.text??'')+'</p><div>'+fnButton('retry','再戰一次','flag','bf-main')+fnButton('exit','離場','exit')+'</div></div>';
 }
 function chooseUnit(v){
  if(busy||state.status!=='playing'||!live(v)||v.side!=='player')return;
  selected=v.id;clear();setStatus(v.name+'已選取。選亮起的方格，或使用軍令按鈕。');draw();focus(at(v));
 }
 function queue(a){
  const p=B.preview(state,a);if(p.ok){order=a;mode=a.type;draw()}sayPreview(p);
 }
 function tile(x,y){
  if(busy||state.status!=='playing')return;
  const other=find(x,y),u=active();
  if(other?.side==='player'){chooseUnit(other);return}
  if(!u){const t=B.terrainAt(x,y);setStatus(loc(pt(x,y))+' · '+t.name+'。先點藍色軍旗選一支部隊。');return}
  const isGate=atGate(x,y)&&gate().hp>0;
  if((other||isGate)&&mode!=='move'){queue({type:'attack',id:u.id,target:isGate?'gate':other.id});return}
  if(!other&&mode!=='attack'){queue({type:'move',id:u.id,x,y});return}
  setStatus(mode==='move'?'請選擇沒有部隊、並有藍點的可達地塊。':'請選紅色框線中的敵軍或城門。');
 }
 function setMode(name){
  const u=active(),actions=options();if(!u||!actions[name]||busy||state.status!=='playing')return;
  if(name==='guard'){queue({type:'guard',id:u.id});q(g,'[data-bf-act=confirm]')?.focus({preventScroll:true});return}
  if(!actions[name].length)return;
  order=null;mode=name;draw();setStatus(name==='move'?'選藍色的目的地，確認後移動。':'選紅框敵軍或城門，確認後出手。');
 }
 function flash(where,cls,txt=''){
  if(!where)return;const e=document.createElement('span');e.className='bf-effect '+cls;pos(e,where.x,where.y);e.textContent=txt;fx.append(e);return e;
 }
 function tracer(event,kind){
  if(!event.from||!event.to)return;
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 800 600');s.classList.add('bf-projectile',kind);
  const line=document.createElementNS('http://www.w3.org/2000/svg','path');
  const ax=event.from.x*100+50,ay=event.from.y*100+45,bx=event.to.x*100+50,by=event.to.y*100+45;
  line.setAttribute('d','M'+ax+' '+ay+' Q'+((ax+bx)/2)+' '+((ay+by)/2-20)+' '+bx+' '+by);
  s.append(line);fx.append(s);return s;
 }
 async function animate(event,ticket){
  const still=()=>!disposed&&ticket===run;
  if(!still())return;
  const dt=matchMedia('(prefers-reduced-motion: reduce)').matches?.06:1;
  setStatus(event.text??'');
  const n=pieces.get(event.actor),target=pieces.get(event.target);
  if(event.type==='move'&&n){
   const path=event.path?.length?event.path:[event.to].filter(Boolean);
   n.classList.add('bf-moving');
   for(const step of path){if(!still())return;pos(n,step.x,step.y);await wait(116*dt)}
   n.classList.remove('bf-moving');
  }else if(event.type==='attack'){
   const trail=tracer(event,event.side==='player'?'bf-trail-blue':'bf-trail-red');
   if(n&&event.from&&event.to){n.classList.add('bf-striking');n.style.setProperty('--jab-x',Math.sign(event.to.x-event.from.x)*20+'%');n.style.setProperty('--jab-y',Math.sign(event.to.y-event.from.y)*20+'%')}
   await wait(98*dt);if(!still())return;
   const damage=flash(event.to,'bf-hit','−'+(event.damage??''));
   target?.classList.add('bf-hit-piece');
   if(target){
     const old=Number(target.dataset.visibleHp??state.units.find(u=>u.id===event.target)?.hp??0),hp=Math.max(0,old-(event.damage??0)),cap=state.units.find(u=>u.id===event.target)?.maxHp||1;
     target.dataset.visibleHp=hp;q(target,'.bf-piecehp').style.setProperty('--hp',(100*hp/cap)+'%');
   }
   await wait(244*dt);if(!still())return;
   n?.classList.remove('bf-striking');target?.classList.remove('bf-hit-piece');if(event.routed&&target){target.classList.add('bf-retreat');await wait(106*dt);target.remove();pieces.delete(event.target)}
   damage?.remove();trail?.remove();
  }else if(event.type==='guard'){
   const shield=flash(event.to,'bf-shield','守');n?.classList.add('bf-defending');await wait(148*dt);shield?.remove();
  }else if(event.type==='breach'){
   const boom=flash(event.to,'bf-breach','破');if(event.to)tiles[at(event.to)]?.classList.add('bf-gateopen');await wait(272*dt);boom?.remove();
  }else await wait(148*dt);
 }
 async function submit(a){
  if(busy||state.status!=='playing')return;
  let next;try{next=B.apply(state,a)}catch(e){setStatus(e.message);return}
  clear();busy=true;draw();
  const ticket=++run;
  for(const event of next.events) await animate(event,ticket);
  if(disposed||ticket!==run)return;
  state=next;busy=false;
  for(const n of pieces.values())delete n.dataset.visibleHp;
  draw();
  setStatus(next.events.at(-1)?.text??next.log[0]?.text??'軍令已執行。');
  if(state.status!=='playing')q(g,'.bf-result [data-bf-act=retry]')?.focus({preventScroll:true});
  else if(active())focus(at(active()));
 }
 function replay(){
  if(busy)return;
  reset();
  for(const n of pieces.values())n.remove();pieces.clear();fx.replaceChildren();
  draw();setStatus('全軍重新列陣。點藍色軍旗選取部隊。');focus(at(state.units[0]));
 }
 function action(name){
  if(name==='exit'&&typeof onExit==='function'){cleanup();onExit();return}
  if(name==='retry'){replay();return}
  if(busy||state.status!=='playing')return;
  if(name==='move'||name==='attack'||name==='guard'){setMode(name);return}
  if(name==='cancel'){clear();draw();setStatus('軍令已取消。');if(active())focus(at(active()));return}
  if(name==='confirm'&&order){submit(order);return}
  if(name==='end')submit({type:'end'});
 }
 function click(e){
  const cmd=e.target.closest('[data-bf-act]');if(cmd){if(!cmd.disabled)action(cmd.dataset.bfAct);return}
  const unit=e.target.closest('[data-bf-unit]');if(unit){chooseUnit(state.units.find(v=>v.id===unit.dataset.bfUnit));return}
  const target=e.target.closest('[data-bf-tile]');if(target){const [x,y]=target.dataset.bfTile.split(',').map(Number);focus(at({x,y}));tile(x,y);return}
 }
 function keyboard(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  const n=e.target.closest('[data-bf-tile]');
  if(n&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   const [x,y]=n.dataset.bfTile.split(',').map(Number),dx=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0),dy=(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0);
   e.preventDefault();focus(at({x:Math.max(0,Math.min(B.BOARD.width-1,x+dx)),y:Math.max(0,Math.min(B.BOARD.height-1,y+dy))}));return
  }
  const cmds={m:'move',a:'attack',g:'guard',Escape:'cancel'};
  if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(order&&n.classList.contains('bf-wanted')){action('confirm');return}const [x,y]=n.dataset.bfTile.split(',').map(Number);tile(x,y);return}
  const k=cmds[e.key]??cmds[e.key.toLowerCase()];
  if(k){e.preventDefault();action(k)}
 }
 function cleanup(){if(disposed)return;disposed=true;++run;g.removeEventListener('click',click);g.removeEventListener('keydown',keyboard)}
 g.addEventListener('click',click);
 g.addEventListener('keydown',keyboard);
 draw();setStatus('先選一支藍色軍旗。可從正門攻城，或沿南側高地迂迴。');
 const first=state.units.find(u=>u.side==='player'&&live(u));if(first){tiles[0].tabIndex=-1;hover=at(first);tiles[hover].tabIndex=0}
 return cleanup;
}
