// Robi stan-projektu.pdf z strony i sprawdza, że to jedna kartka A4: node pdf.js
const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:794,height:1123}});
await p.goto('file://'+path.join(__dirname,'strona/index.html'));await p.emulateMedia({media:'print'});await p.waitForTimeout(800);
const m=await p.evaluate(()=>{const m=document.querySelector('main');return[m.scrollHeight,m.clientHeight]});
console.log(m[0]<=m[1]?'OK, mieści się':'ZA DŁUGIE: skróć wpisy albo zmniejsz font-size w @media print',m);
await p.pdf({path:path.join(__dirname,'stan-projektu.pdf'),preferCSSPageSize:true,printBackground:true});await b.close()})()
