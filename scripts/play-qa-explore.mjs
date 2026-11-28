import {setup} from './play-qa-cdp.mjs';
const b=await setup({width: +(process.env.QA_WIDTH||390),height:+(process.env.QA_HEIGHT||844)});
const query=(x)=>x.split(':').length<2?'[data-act="'+x+'"]':'[data-act="'+x.split(':')[0]+'"][data-val="'+x.split(':')[1]+'"]';
try{
 await b.navigate(b.url);
 for(const x of process.argv.slice(2)){
  if(x==='reload'){await b.call('Page.reload');await b.wait('document.readyState==="complete"');continue}
  const q=query(x);await b.wait('document.querySelector('+JSON.stringify(q)+')');await b.click(q);
 }
 const controls=await b.evaluate(`[...document.querySelectorAll('button,input,select,[role=button]')].filter(n=>n.getClientRects().length).map(n=>[n.dataset.act,n.dataset.val,n.dataset.field,n.tagName,n.disabled,n.textContent?.trim().slice(0,72),n.tagName==='SELECT'?[...n.options].map(o=>[o.value,o.text]):null])`);
 console.log(JSON.stringify({url:b.url,controls,text:await b.evaluate('document.body.innerText.slice(0,3800)'),storageKeys:await b.evaluate('Object.keys(localStorage)'),errors:b.events},null,2));
}finally{await b.close()}
