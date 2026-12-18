import { chromium } from '@playwright/test';
import { readFile,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const gest=process.argv.includes('--gest');
const {families,products,mark,word,fonts,spacing}=await import(gest?'./gest.mjs':'./marks.mjs');

const dir='test-results/design/'+(gest?'gest/':'brands/');
const page=dir+'identyfikacja.html';
const screens=await Promise.all(families.map((_,f)=>Promise.all(products.map((_,i)=>Promise.all(
  [1440,390].map(async w=>'data:image/jpeg;base64,'+(await readFile(dir+f+i+'-'+w+'.jpg')).toString('base64'))
)))));
const labels=families.map((fam,f)=>`<section class="family" id="f${f}">
<div class="intro"><span>0${f+1}</span><b>${fam.name}</b><small>${fam.note}</small></div>
${products.map((name,i)=>`<a download="${fam.name}-${name}.svg" href="data:image/svg+xml,${encodeURIComponent(mark(f,i))}" aria-label="Pobierz SVG — ${name}, ${fam.name}" style="background:${i?fam.paper:gest?fam.ink:[fam.paper,fam.ink,'#171625'][f]};color:${i||(!gest&&!f)?fam.ink:fam.paper}">
${mark(f,i)}<div style="font:${fonts[f].replaceAll('"',"'")};letter-spacing:${spacing?.[f]??['-.055em','.01em','-.075em'][f]}">${word(f,i)}</div></a>`).join('')}</section>`).join('');
await writeFile(page,`<!doctype html>
<html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Trzy kierunki · Tactics Made Clear</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eeefed;color:#172125;font:15px/1.45 system-ui}
main{width:min(1550px,100%);margin:auto;padding:20px 2.5%}
nav,header,.intro{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{position:sticky;top:0;z-index:2;background:#eeefed;padding:10px 0;margin-bottom:8px;justify-content:space-between}
h1{font-size:23px;margin:0;letter-spacing:-.05em}
button{color:#334046;border:1px solid #c7cecb;border-radius:22px;padding:10px 17px;font:inherit;cursor:pointer;background:white}
button[aria-pressed=true]{color:white;background:#152423;border-color:#152423}
#logos{display:grid;gap:8px;padding:8px;background:#eeefed}
.family{display:grid;grid-template-columns:1.04fr repeat(3,1fr);gap:8px}
.family a,.intro{padding:18px 12px;min-height:188px;border-radius:14px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-decoration:none}
.family a:hover{box-shadow:inset 0 0 0 2px #879c93}
.intro{align-items:flex-start;gap:5px;padding:16px 21px;background:white}
.intro span{font-size:11px;letter-spacing:.1em;color:#576664;font-weight:700}
.intro b{font-size:26px;letter-spacing:-.045em}
.intro small{font-size:14px;color:#445453}
.family svg{width:93px;height:93px;margin-bottom:8px}
#examples{margin-top:24px;scroll-margin-top:115px}
.pair{display:grid;grid-template-columns:1440fr 310fr;align-items:start;gap:16px;margin:14px 0 30px}
.pair img{border-radius:11px;width:100%;display:block;cursor:zoom-in;box-shadow:0 6px 16px #18252b12}
.pair .mobile{border:5px solid #1d232c;border-radius:22px}
h2{font-size:19px;letter-spacing:-.04em;margin:0}
p{margin:8px;color:#50605e}
dialog{background:transparent;max-width:100%;padding:0;border:0}
dialog::backdrop{background:#121c22de}dialog img{max-width:96vw;max-height:92vh;display:block;cursor:zoom-out}
@media(max-width:850px){.family{grid-template-columns:repeat(3,1fr)}.intro{grid-column:1/-1;min-height:auto;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px}.family a{min-height:108px;padding:8px 0}.family a div{font-size:clamp(10px,2.7vw,18px)!important}.family svg{width:58px;height:58px}.pair{grid-template-columns:1fr}.pair .mobile{max-width:390px;margin:auto}.intro small{font-size:12px}.intro b{font-size:20px}button{padding:8px 12px}.intro{padding:10px}.intro span{display:none}}
</style>
<main><header><h1>Tactics Made Clear / ${gest?'Gest + Ekipa':'Identyfikacja'}</h1><nav>${families.map((f,i)=>'<button data-family="'+i+'">'+f.name+'</button>').join('')}</nav></header>
<div id="logos">${labels}</div>
<p>Kliknij znak, aby pobrać SVG. Wybierz kierunek u góry, aby zmienić wygląd stron poniżej.</p>
<div id="examples"></div></main>
<dialog aria-label="Powiększenie"><img alt=""></dialog>
<script>
const data=${JSON.stringify(screens)},names=${JSON.stringify(products)},titles=${JSON.stringify(families.map(f=>f.name))}
function show(f){
  document.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===f))
  document.querySelector('#examples').innerHTML=names.map((name,i)=>'<h2>'+titles[f]+' / '+name+'</h2><div class="pair"><img alt="'+name+' na komputerze" src="'+data[f][i][0]+'"><img class="mobile" alt="'+name+' na telefonie" src="'+data[f][i][1]+'"></div>').join('')
}
const dialog=document.querySelector('dialog')
document.querySelector('#examples').onclick=e=>{if(e.target.tagName==='IMG'){dialog.querySelector('img').src=e.target.src;dialog.showModal()}}
dialog.onclick=()=>dialog.close()
document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{show(i); document.querySelector('#examples').scrollIntoView()})
show(Number(location.hash.slice(1)) % 3 || 0)
</script></html>`);
const b=await chromium.launch(process.env.DESIGN_BROWSER?{channel:process.env.DESIGN_BROWSER}:{});
try {
  const p=await b.newPage({viewport:{width:1360,height:960}});
  await p.goto(pathToFileURL(page).href);
  await p.addStyleTag({content:"header{position:static}"});
  await p.locator('#logos').screenshot({path:dir+'znaki.png'});
  for(let f=0;f<3;f++){
    await p.locator('button').nth(f).click();
    await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.pair img'),img=>img.decode())));
    await p.locator('#examples').screenshot({path:dir+'strony-'+f+'.jpg',quality:90});
    await p.locator('.pair').nth(f).screenshot({path:dir+'para-'+f+'.jpg',quality:92});
  }
} finally {await b.close()}
