import { readFile, writeFile } from 'node:fs/promises';

const views = [
  ['studio','Studio'],
  ['rondo','Rondopedia'],
  ['rondo-detail','Karta ronda'],
  ['auty','Throwinpedia'],
  ['auty-detail','Karta autu'],
];
const folder = 'test-results/design';
const images = await Promise.all(views.map(async ([name,title], i) => {
  const sources = await Promise.all([1440,390].map(async width => {
    const bytes = await readFile(folder+'/'+name+'-'+width+'.png');
    return '<img width="'+width+'" alt="'+title+' '+width+' px" src="data:image/png;base64,'+bytes.toString('base64')+'">';
  }));
  return '<section '+(i?'hidden':'')+'>'+sources.join('')+'</section>';
}));
await writeFile(folder+'/projekt.html',`<!doctype html>
<html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tactics Made Clear · projekt</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#e8ebee;color:#142332;font:15px/1.5 system-ui}
nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#101b2a;padding:14px 3%;position:sticky;top:0;z-index:1}
b{margin-right:auto;letter-spacing:-.7px;font-size:19px;color:white}
button{color:white;background:#26344b;padding:10px 14px;border:0;border-radius:20px;cursor:pointer;font:inherit}
button[aria-pressed=true]{background:#51ecba;color:#111a23}
section:not([hidden]){display:grid;grid-template-columns:1440fr 390fr;gap:2%;align-items:start;padding:0 3% 4%}
img{width:100%;border-radius:14px;box-shadow:0 10px 30px #10274622}
p{margin:18px 3%;font-size:13px}
@media(max-width:850px){section:not([hidden]){display:flex;flex-direction:column;gap:20px}img:last-child{width:min(390px,100%);order:-1;margin:auto}button{font-size:12px;padding:7px}b{width:100%}}
</style>
<nav><b>Tactics Made Clear</b>${views.map(([,title],i)=>'<button aria-pressed="'+(i===0)+'">'+title+'</button>').join('')}</nav>
<p>Pełne widoki z lokalnej wersji aplikacji · 1440 i 390 px · Dane demonstracyjne</p>
${images.join('')}
<script>
const buttons=document.querySelectorAll('button')
buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach((button,j)=>button.setAttribute('aria-pressed',j===i))
  document.querySelectorAll('section').forEach((section,j)=>section.hidden=j!==i)
  scrollTo(0,0)
})
</script></html>`);
