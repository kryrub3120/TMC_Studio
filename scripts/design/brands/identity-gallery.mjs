import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
import { products } from './marks.mjs';
import { symbol, accents, ink } from './identity.mjs';

const dir='test-results/design/identity/';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch(process.env.DESIGN_BROWSER?{channel:process.env.DESIGN_BROWSER}:{});
const ids=['studio','rondopedia','throwinpedia'];
const contexts = [0,1,2].map(i=>({i,name:products[i],path:'/pl/',id:ids[i]}));
contexts.push({i:1,name:'Karta ronda',path:'/pl/ronda/demo-r-9000/',id:'rondo'},
  {i:2,name:'Karta autu',path:'/pl/auty/demo-a-9000/',id:'aut'});
try {
  const views=await Promise.all(contexts.map(async ({i,id,path,name})=>{
    const p=await browser.newPage({locale:'pl-PL'});
    p.setDefaultTimeout(7500);
    await p.goto('http://127.0.0.1:'+(4651+i)+path+'?brand=6');
    await p.getByText(i?'Odrzucam':'Odrzuć zbędne',{exact:true}).click();
    if(i) await p.locator(path==='/pl/'?'#results article':'.kit-drill-diagram svg').first().waitFor();
    await p.evaluate(async()=>{
      await document.fonts.load('600 16px TmcInter','Ćwiczenie na jutro');
      await document.fonts.ready;
    });
    let images='';
    for (const width of [320,768,1440,390]) {
      await p.setViewportSize({width,height:width===1440?960:844});
      await p.waitForTimeout(200);
      const stats=await p.evaluate(()=>({
        overflow:document.documentElement.scrollWidth-innerWidth,
        heading:getComputedStyle(document.querySelector('h1')).fontFamily,
        ui:getComputedStyle(document.querySelector('main')).fontFamily
      }));
      assert.equal(stats.overflow,0,id+' '+width);
      assert.match(stats.heading,/Impact/);
      assert.match(stats.ui,/TmcInter/);
      if (width!==1440 && width!==390) continue;
      const shot=await p.screenshot({fullPage:true,quality:90,type:'jpeg'});
      images+='<img width="'+width+'" alt="'+name+' · '+width+' px" src="data:image/jpeg;base64,'+shot.toString('base64')+'">';
      await p.screenshot({path:dir+id+'-'+width+'.png'});
    }
    await p.close();
    return '<section>'+images+'</section>';
  }));
  const logos=products.map((name,i)=>`<a download="${ids[i]}.svg" href="data:image/svg+xml,${encodeURIComponent(symbol(i))}" style="color:${i?ink:'#fff'};background:${i?'#fcfcf9':ink};border-bottom:5px solid ${accents[i]}">${symbol(i)}${name.toUpperCase()}</a>`).join('');
  await Promise.all(ids.map((id,i)=>writeFile(dir+id+'.svg',symbol(i))));
  const html=`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zryw + Razem · Tactics Made Clear</title>
  <style>
  *{box-sizing:border-box}body{font:15px system-ui;margin:0;background:#e6e9e9;color:#10212c}
  nav{position:sticky;top:0;background:#101d26;color:white;padding:15px 3%;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
  b{margin-right:auto;font-size:19px;letter-spacing:-.04em}button{background:#21333e;color:white;font:inherit;border:0;border-radius:20px;padding:10px 15px;cursor:pointer}
  button[aria-pressed=true]{color:#101d26;background:#acfa68}
  #logos,section:not([hidden]){display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:18px 3%}
  #logos a{display:flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;font:italic 900 29px "Avenir Next Condensed",Impact,sans-serif;letter-spacing:-.012em;padding:22px 0;border-radius:14px}
  svg{width:65px;height:65px}section:not([hidden]){grid-template-columns:1440fr 390fr;align-items:start;padding-top:0}
  img{width:100%;border-radius:12px;box-shadow:0 6px 24px #0e233412}
  @media(max-width:850px){section:not([hidden]){grid-template-columns:1fr}img:last-child{max-width:390px;order:-1;margin:auto}#logos a{flex-direction:column;font-size:clamp(12px,3vw,20px);padding:10px 0;gap:2px}svg{width:42px;height:42px}b{width:100%}button{font-size:12px;padding:8px}#logos{gap:4px}nav{position:static}}
  </style><nav><b>Zryw + Razem</b>${contexts.map(({name})=>'<button>'+name+'</button>').join('')}</nav>
  <div id="logos">${logos}</div>${views.join('')}
  <script>
  const buttons=document.querySelectorAll('button')
  function show(n){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===n))
    document.querySelectorAll('section').forEach((el,j)=>el.hidden=j!==n)
    scrollTo(0,0)
  }
  buttons.forEach((b,j)=>b.onclick=()=>show(j))
  show(Math.max(0,Math.min(4,Number(location.hash.slice(1))||0)))
  </script></html>`;
  await writeFile(dir+'projekt.html',html);
  const gallery=await browser.newPage({viewport:{width:1350,height:900}});
  await gallery.goto(pathToFileURL(dir+'projekt.html').href);
  await gallery.locator('#logos').screenshot({path:dir+'logos.png'});
  for(const [j] of contexts.entries()){
    await gallery.locator('button').nth(j).click();
    assert.equal(await gallery.locator('section:visible img').evaluateAll(imgs=>imgs.filter(im=>im.naturalWidth).length),2);
  }
} finally { await browser.close(); }
