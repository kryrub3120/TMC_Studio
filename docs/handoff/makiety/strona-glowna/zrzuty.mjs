import{createRequire}from'node:module';const{chromium}=createRequire('/home/user/TMC_Studio/')('@playwright/test');
import{execFile}from'node:child_process';
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const only=process.argv[2]||'abcde';
await Promise.all([...only].flatMap(k=>[['pc',1440,900],['tel',390,844]].map(async([n,w,h])=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:n==='tel'?1.5:1});
p.on('pageerror',e=>console.log(k,n,e.message));p.on('response',r=>r.status()>=400&&console.log(k,r.url()));
await p.goto('http://localhost:8123/'+k+'.html');await p.waitForTimeout(1500);
// Duże "vh" po rozciągnięciu okna psuje hero, więc zamrażamy wysokości.
await p.evaluate(()=>{document.querySelectorAll('.hero,.trzy a,.kon .film').forEach(e=>{e.style.minHeight=e.offsetHeight+'px'});document.querySelectorAll('.przyk').forEach(e=>e.style.position='static');document.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()})});await p.waitForTimeout(700);
const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);const H=await p.evaluate(()=>document.body.scrollHeight);console.log(k,n,'wysokość',H,'wystaje',over);
await p.screenshot({path:`/tmp/pg/${k}-${n}.png`,fullPage:true});await p.close()})));await b.close();
