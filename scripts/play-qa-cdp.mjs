/* QA only: clean test profile, local static server, real click and keyboard input. Node 22+. */
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mimes={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'};
export const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function reserve(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const n=s.address().port;await new Promise(r=>s.close(r));return n}
export async function setup({width=390,height=844,url=process.env.QA_URL}={}){
 const tmp=await mkdtemp(path.join(tmpdir(),'mei-playqa-')); let srv;
 if(!url){srv=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname), file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}const data=await readFile(file);res.writeHead(200,{'Content-Type':mimes[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data)}catch{res.writeHead(404).end('not found')}});await new Promise(r=>srv.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+srv.address().port+'/'}
 const port=await reserve();const exe=process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
 const chrome=spawn(exe,['--headless=new','--disable-gpu','--disable-default-apps','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--user-data-dir='+tmp,'--remote-debugging-port='+port,'--window-size='+width+','+height,'about:blank'],{stdio:'ignore'});
 let page;
 for(let i=0;i<120;i++){try{page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');if(page)break}catch{}await nap(100)}
 if(!page){chrome.kill();srv?.close();throw Error('Isolated Chrome CDP not reachable')}
 const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 const pending=new Map(),events=[];let id=0;
 ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(!p)return;pending.delete(x.id);x.error?p.reject(Error(JSON.stringify(x.error))):p.resolve(x.result)}else if(['Runtime.exceptionThrown','Page.javascriptDialogOpening','Network.loadingFailed','Runtime.consoleAPICalled'].includes(x.method)){events.push(x)}};
 const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=500});
 const evaluate=async exp=>{const v=await call('Runtime.evaluate',{expression:exp,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description||v.exceptionDetails.text);return v.result.value};
 const wait=async (exp,timeout=10000)=>{const st=Date.now();let last;while(Date.now()-st<timeout){try{last=await evaluate(exp);if(last)return last}catch{}await nap(60)}throw Error('Timeout waiting for '+exp+'; last='+JSON.stringify(last))};
 const navigate=async target=>{await call('Page.navigate',{url:target});await wait("document.readyState==='complete' && location.href!=='about:blank'")};
 const clickVar=async expr=>{const xy=await evaluate('(()=>{const n=('+expr+');if(!n)throw Error("Missing element");if(n.disabled||n.getAttribute("aria-disabled")==="true")throw Error("Disabled control "+n.textContent);n.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});const r=n.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);if(!(hit===n||n.contains(hit)))throw Error("Covered "+n.textContent+" by "+hit?.outerHTML?.slice(0,150));return [x,y]})()');if(width<=500){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xy[0],y:xy[1]}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])await call('Input.dispatchMouseEvent',{type,x:xy[0],y:xy[1],button:'left',buttons,clickCount:1})}await nap(20)};
 if(width<=500)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const screenshot=async f=>{await mkdir(path.dirname(f),{recursive:true});const image=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(f,Buffer.from(image.data,'base64'))};
 const close=async()=>{try{ws.close();chrome.kill('SIGTERM');await Promise.race([new Promise(r=>chrome.once('exit',r)),nap(2000)])}finally{srv?.close();await rm(tmp,{force:true,recursive:true}).catch(()=>{})}};
 return {call,evaluate,wait,clickVar,click:q=>clickVar('document.querySelector('+JSON.stringify(q)+')'),screenshot,close,navigate,url,events,width,height};
}
