// Nagranie makiety na działającej aplikacji (dev, port 3000). Pasek jest wstrzyknięty: to wzór wyglądu, nie kod do wklejenia.
// `./shot.mjs`: otwiera /board z animacją z start.mjs w localStorage (pc 1440x900, iPad 1180x820, telefon 390x844).
import {open,chromium} from './shot.mjs';import {mkdirSync,writeFileSync,rmSync} from 'fs';
const TX=[['Dokończ akcję: dodaj ruch.','Dokończ akcję: dodaj ruch.'],['Przeciągnij piłkę do bramki.','Przeciągnij piłkę do bramki.'],['Odtwórz swoją animację.','Odtwórz swoją animację.']];
async function flow(b,k){const tel=k==='tel',touch=k!=='pc';const p=await open(b,k,{scale:1});const cdp=await p.context().newCDPSession(p);
 const dir=`f-${k}`;rmSync(dir,{recursive:true,force:true});mkdirSync(dir);
 await p.addStyleTag({content:`
 .iv{display:flex;align-items:center;gap:10px;color:var(--color-text);font:600 14px/18px Inter,sans-serif;white-space:nowrap}
 .iv.t{flex:1;height:48px;padding-left:10px;min-width:0}.iv.d{height:var(--h);box-sizing:border-box;padding:0 6px 0 18px;border-radius:20px;background:var(--color-surface2);flex:none}
 .iv .n{color:#2ee6a6;font-weight:700}.iv .s{flex:1;overflow:hidden;text-overflow:ellipsis}
 .iv button{height:44px;min-height:0;border-radius:12px;padding:0 14px;font-weight:700;font-size:14px}.iv .m{background:#2ee6a6;color:#092d28}.iv .o{border:1.5px solid #7f93b8}
 .iv .x{width:44px;height:44px;padding:0;display:grid;place-items:center}
 .ring{position:fixed;z-index:9999;pointer-events:none;border:3px solid #ffd60a;box-shadow:0 0 0 5px #ffd60a44}
 #cur{position:fixed;z-index:99999;left:0;top:0;pointer-events:none;opacity:0}
 #aim{position:fixed;inset:0;width:100vw;height:100vh;z-index:9998;pointer-events:none}`});
 await p.evaluate(touch=>{const c=document.createElement('div');c.id='cur';c.innerHTML=touch?'<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:#fff6;border:3px solid #fff"></div>':'<svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2v22l6-5 4 9 4-2-4-9h8z" fill="#fff" stroke="#0b1220" stroke-width="2"/></svg>';document.body.append(c)},touch);
 let last=null;
 const strip=async(i)=>{last=i;await p.evaluate(([i,tel,TX])=>{document.querySelectorAll('.iv').forEach(e=>e.remove());
   if(!tel&&!window.W0){const fx=document.querySelector('[data-testid=focus-effects]').getBoundingClientRect();const v=document.querySelector('[data-testid=view-button]').closest('.coach-pill,.coach-group')?.getBoundingClientRect();window.H0=fx.height;window.W0=(v?v.right:fx.right)-fx.left}
   const row=tel?document.querySelector('[data-testid=phone-tools]'):document.querySelector('[data-testid=focus-effects]').parentElement;
   if(!row)return;
   if(tel)[...row.children].forEach(e=>e.style.display=i===null?'':'none');
   else {const fx=document.querySelector('[data-testid=focus-effects]');[fx].forEach(e=>e.style.display=i===null?'':'none');let r=document.querySelector('[data-testid=view-button]')?.closest('.coach-pill,.coach-group');if(r&&r!==fx)r.style.display=i===null?'':'none';}
   if(i===null)return;const d=document.createElement('div');d.className='iv '+(tel?'t':'d');if(!tel){d.style.width=window.W0+'px';d.style.setProperty('--h',window.H0+'px')};
   const x='<button class="x" aria-label="Zamknij"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5l14 14M19 5 5 19"/></svg></button>';
   d.innerHTML=i<3?`<span class="n">${i+1} z 3</span><span class="s">${TX[i][0]}</span>${x}`:`<span class="s">${tel?'Gol!':'Gol! To Twoja pierwsza animacja.'}</span><button class="o">Zacznij własną</button><button class="m">Zobacz w 2,5D</button>${x}`;
   if(tel)row.append(d);else document.querySelector('[data-testid=focus-effects]').after(d);},[i,tel,TX])};
 const ring=(sel,pt)=>p.evaluate(([sel,pt])=>{document.querySelectorAll('.ring,#aim').forEach(e=>e.remove());if(!sel&&!pt)return;const r=document.createElement('div');r.className='ring';
   if(sel){const q=document.querySelector(`[data-testid=${sel}]`).getBoundingClientRect();r.style.cssText=`left:${q.left-4}px;top:${q.top-4}px;width:${q.width+8}px;height:${q.height+8}px;border-radius:16px`}
   else {const [x,y,gx,gy]=pt;r.style.cssText=`left:${x-19}px;top:${y-19}px;width:38px;height:38px;border-radius:50%`;
    const l=Math.hypot(gx-x,gy-y),sx=x+(gx-x)/l*24,sy=y+(gy-y)/l*24,ex=gx-(gx-x)/l*4,ey=gy-(gy-y)/l*4;
    document.body.insertAdjacentHTML('beforeend',`<svg id="aim"><defs><marker id="ah" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="12" refY="7" orient="auto"><path d="M0 0v14l14-7z" fill="#ffd60a"/></marker></defs><path d="M${sx} ${sy}L${ex} ${ey}" stroke="#ffd60a" stroke-width="3.5" stroke-dasharray="9 8" fill="none" marker-end="url(#ah)"/></svg>`)}
   document.body.append(r)},[sel,pt]);
 const cur=(x,y,o=1,s=1)=>p.evaluate(([x,y,o,s])=>{const c=document.getElementById('cur');c.style.transform=`translate(${x}px,${y}px) scale(${s})`;c.style.opacity=o},[x,y,o,s]);
 const still=n=>p.screenshot({path:`s-${k}-${n}.png`});
 const view=await p.getByTestId('board-viewport').evaluate((b,tel)=>{const x=b.querySelector('.konvajs-content').getBoundingClientRect();const [W,H]=tel?[760,1130]:[1130,760];return{x:x.left+Number(b.dataset.panX),y:x.top+Number(b.dataset.panY),w:b.clientWidth,h:b.clientHeight,z:Number(b.dataset.userZoom),W,H,d:{...b.dataset}}},tel);
 console.log(k,JSON.stringify(view));
 const sc=Math.min((view.w-16)/view.W,(view.h-16)/view.H,2.8)*view.z;
 const at=([d,w])=>tel?[view.x+(40+w*10)*sc,view.y+(40+(105-d)*10)*sc]:[view.x+(40+d*10)*sc,view.y+(40+w*10)*sc];
 await p.clock.install();await p.clock.pauseAt(Date.now()+1000);
 let n=0;const FPS=12;const shoot=async(m=1)=>{for(let i=0;i<m;i++){await p.clock.runFor(1000/FPS);const{data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:92});writeFileSync(`${dir}/${String(n++).padStart(4,'0')}.jpg`,Buffer.from(data,'base64'))}};
 let rest=tel?[200,600]:[700,600];
 const reach=async q=>{for(let i=1;i<=7;i++){const t=i/7;await cur(rest[0]+(q[0]-rest[0])*t,rest[1]+(q[1]-rest[1])*t);await shoot()}rest=q};
 const mid=async id=>{const r=await p.getByTestId(id).boundingBox();return[r.x+r.width/2,r.y+r.height/2]};
 const tap=async id=>{const q=await mid(id);await reach(q);await cur(...q,1,.85);await shoot(2);await p.evaluate(id=>document.querySelector(`[data-testid=${id}]`).click(),id);await cur(...q)};
 const playing=()=>p.evaluate(()=>/M6 4h4/.test(document.querySelector('[data-testid=motion-play] path').getAttribute('d')));
 const run=async(shotAt,name)=>{for(let i=0;i<150;i++){await shoot();if(i===shotAt)await still(name);if(i>3&&!await playing())break}};
 await shoot(6);await p.evaluate(()=>document.querySelector('[data-testid=motion-play]').click());await run(17,'1');await shoot(4);
 await strip(0);await ring('motion-add');await shoot(3);await still('2');await shoot(12);await tap('motion-add');await shoot(2);
 const B=at([95.6,57.4]),G=at([105.8,36]);await strip(1);await ring(null,[...B,...G]);await cur(...rest,0);await shoot(3);await still('3');await shoot(10);await reach(B);
 if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:B[0],y:B[1],id:1}]});else{await p.mouse.move(...B);await p.mouse.down()}
 await shoot(2);
 for(let i=1;i<=14;i++){const t=i/14,q=[B[0]+(G[0]-B[0])*t,B[1]+(G[1]-B[1])*t];if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:q[0],y:q[1],id:1}]});else await p.mouse.move(...q);if(i===3)await ring();await cur(...q);await shoot()}
 if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.mouse.up();rest=G;await shoot(2);
 await p.keyboard.press('Escape');await shoot(2);
 await strip(2);await ring('motion-play');await cur(...rest,0);await shoot(3);await still('4');await shoot(10);await tap('motion-play');await ring();await cur(...rest,0);await run();
 await strip(3);await shoot(4);await still('5');await shoot(14);
 const q=await p.evaluate(()=>{const r=document.querySelector('.iv .m').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await reach(q);await cur(...q,1,.85);await shoot(2);
 await strip(null);await cur(0,0,0);await p.evaluate(tel=>(document.querySelector('[data-testid=view-tilted]')??document.querySelector('[data-testid=open-show]')).click(),k==='tel');
 for(let i=0;i<20;i++){await p.clock.runFor(100);await new Promise(r=>setTimeout(r,40))}
 await still('6a');await shoot(45);await still('6');
 console.log(k,'frames',n);await p.context().close()}
const b=await chromium.launch();const r=await Promise.allSettled((process.argv[2]?.split(',')??['pc','tel','ipad']).map(k=>flow(b,k)));r.forEach(x=>x.reason&&console.log(x.reason));await b.close();
