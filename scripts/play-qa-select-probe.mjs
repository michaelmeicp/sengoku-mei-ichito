import {setup,nap} from './play-qa-cdp.mjs';import {driver} from './play-qa-ui-helpers.mjs';
const b=await setup({width:1280,height:900}),d=driver(b);
try{await b.navigate(b.url);await d.act('new');await d.act('launch');await d.act('nav','war');
await b.evaluate(`window.qaLog=[];for(const t of ['keydown','keyup','input','change','click','blur','focusout'])document.addEventListener(t,e=>window.qaLog.push([t,e.key,e.target.dataset?.field,e.target.value]),true)`);await b.evaluate('document.querySelector("[data-field=war-to]").focus()');
for(const c of ['犬','岡','清']){const u=c.codePointAt(0);for(const type of ['rawKeyDown','char','keyUp'])await b.call('Input.dispatchKeyEvent',{type,key:c,text:type==='char'?c:undefined,windowsVirtualKeyCode:u});await nap(60);console.log('typeahead',c,await b.evaluate('({v:document.querySelector("[data-field=war-to]").value,log:qaLog.splice(0)})'))}
for(const [key,code,n] of [['ArrowDown','ArrowDown',40],['Enter','Enter',13],['ArrowDown','ArrowDown',40],['Enter','Enter',13],['Home','Home',36],['ArrowDown','ArrowDown',40],['Tab','Tab',9]]){await d.key(key,code,n);await nap(80);console.log(key,await b.evaluate('({v:document.querySelector("[data-field=war-to]").value,focus:document.activeElement.dataset.field,log:qaLog.splice(0)})'))}
}finally{await b.close()}
