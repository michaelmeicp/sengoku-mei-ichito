import {setup} from './play-qa-cdp.mjs';
const b=await setup();
try{await b.navigate('data:text/html,<meta name=viewport content="width=device-width"><button id=t onclick="this.innerText=123">test</button>');await b.click('#t');console.log({realInput:await b.evaluate('document.querySelector("#t").innerText'),userAgent:await b.evaluate('navigator.userAgent')})}finally{await b.close()}
