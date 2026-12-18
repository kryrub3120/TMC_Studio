import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const gest=process.argv.includes('--gest');
const {skin}=await import(gest?'./gest-skin.mjs':'./skin.mjs');
const {mark}=await import(gest?'./gest.mjs':'./marks.mjs');
const folder='test-results/design/'+(gest?'gest':'brands');
await mkdir(folder,{recursive:true});
const b=await chromium.launch(process.env.DESIGN_BROWSER?{channel:process.env.DESIGN_BROWSER}:{});
try {
  await Promise.all([0,1,2].map(async i=>{
    const p=await b.newPage({locale:'pl-PL'});
    await p.goto('http://127.0.0.1:'+(4651+i)+'/pl/');
    await p.getByText(i?'Odrzucam':'Odrzuć zbędne',{exact:true}).click();
    if(i) await p.locator('#results article').first().waitFor();
    for(const f of [0,1,2]){
      const style=await p.addStyleTag({content:skin(f,i)});
      await writeFile(folder+'/'+f+i+'.svg',mark(f,i));
      for(const width of [1440,390,320]){
        await p.setViewportSize({width,height:width===1440?960:844});
        await p.evaluate(()=>document.fonts.ready);
        await p.waitForTimeout(140);
        const overflow=await p.evaluate(()=>document.body.scrollWidth-innerWidth);
        if(overflow) throw Error([f,i,width,overflow].join('/'));
        if(width!==320) await p.screenshot({path:folder+'/'+f+i+'-'+width+'.jpg',quality:94});
      }
      await style.evaluate(el=>el.remove());
    }
  }));
} finally { await b.close(); }
