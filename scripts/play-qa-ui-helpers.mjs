import assert from 'node:assert/strict';
import {nap} from './play-qa-cdp.mjs';
export function driver(b) {
 const sel=(a,v)=>'[data-act='+JSON.stringify(a)+']'+(v===undefined?'':'[data-val='+JSON.stringify(String(v))+']');
 const exists=async(q)=>b.evaluate('!!document.querySelector('+JSON.stringify(q)+')');
 const act=async(a,v)=>{const q=sel(a,v);await b.wait('document.querySelector('+JSON.stringify(q)+')');await b.clickVar('Array.from(document.querySelectorAll('+JSON.stringify(q)+')).find(n=>n.offsetWidth>0&&n.offsetHeight>0&&getComputedStyle(n).visibility!=="hidden")')};
 const rendered=()=>b.evaluate('document.body.innerText');
 const options=async name=>b.evaluate('Array.from(document.querySelector('+JSON.stringify('[data-field="'+name+'"]')+').options,o=>({value:o.value,text:o.text,disabled:o.disabled}))');
 const key=async(key,code,keyCode)=>{for(const type of ['keyDown','keyUp'])await b.call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode})};
 // Programmatic focus plus real native key input; the DOM value is never injected.
 const select=async(name,to)=>{const q='[data-field="'+name+'"]';const opts=await options(name),wanted=opts.findIndex(o=>o.value===String(to));assert.ok(wanted>=0&&!opts[wanted].disabled,'Missing or disabled '+name+':'+to);
 for(let j=0;j<opts.length+3;j++){
  const index=await b.evaluate('(()=>{const n=document.querySelector('+JSON.stringify(q)+');if(!n)throw Error("missing select");n.scrollIntoView({block:"nearest",behavior:"instant"});n.focus();return n.selectedIndex})()');
  if(index===wanted)return;
  if(j===1)await nap(1250); // WebKit/Blink native select type-ahead keeps a short-lived prefix when the same element remains mounted.
  const c=Array.from(opts[wanted].text.trim())[0]; // Chrome/macOS native selects use type-ahead; arrow keys alone only open an OS menu.
  for(const type of ['rawKeyDown','char','keyUp'])await b.call('Input.dispatchKeyEvent',{type,key:c,text:type==='char'?c:undefined,windowsVirtualKeyCode:c.codePointAt(0)});await nap(25);
 }
 assert.fail('Cannot select '+name+':'+to+' with native keyboard')};
 const fill=async(selector,value)=>{const q=JSON.stringify(selector);
 await b.evaluate('(()=>{const n=document.querySelector('+q+');if(!n)throw Error("Missing field");n.focus();n.select()})()');
 if(String(value)==='')await key('Backspace','Backspace',8);else await b.call('Input.insertText',{text:String(value)});await key('Tab','Tab',9);await nap(25)};
 const digest=()=>b.evaluate('({labels:[...document.querySelectorAll("[data-field]")].map(n=>[n.dataset.field,n.value]),controls:[...document.querySelectorAll("[data-act]")].filter(n=>n.getClientRects().length).map(n=>[n.dataset.act,n.dataset.val,n.disabled]),storage:Object.keys(localStorage),overflow:document.documentElement.scrollWidth>innerWidth,text:document.body.innerText.slice(0,1300)})');
 return {sel,act,exists,rendered,options,select,fill,key,digest};
}
