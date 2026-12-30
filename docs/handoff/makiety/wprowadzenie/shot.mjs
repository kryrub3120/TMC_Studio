import {chromium} from '@playwright/test';
import {starter} from './start.mjs';
export const D={pc:[1440,900,0],tel:[390,844,1],ipad:[1180,820,1],lap:[1280,720,0]};
export async function open(b,k,{n=3,step=0,scale=1}={}){const [w,h,t]=D[k];const c=await b.newContext({viewport:{width:w,height:h},hasTouch:!!t,isMobile:!!t,locale:'pl-PL',deviceScaleFactor:scale});const p=await c.newPage();
await p.addInitScript(d=>{if(localStorage.getItem('tmc-language'))return;localStorage.setItem('tmc-language','pl');localStorage.setItem('tmc-studio-board',JSON.stringify(d));localStorage.setItem('tmc-cookie-consent',JSON.stringify({analytics:false,ts:'x'}))},starter(k==='tel',n));
await p.goto('http://127.0.0.1:3000/board');await p.getByTestId('board-viewport').waitFor();await p.waitForTimeout(1500);
if(step){const id=k==='tel'?`step-chip-${step}`:`motion-step-${step}`;await p.getByTestId(id).click();await p.waitForTimeout(400)}
return p;}
export {chromium};
