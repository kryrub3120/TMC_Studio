import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';

const out = 'test-results/design';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.DESIGN_BROWSER ? {channel:process.env.DESIGN_BROWSER} : {});
const errors = [];
try {
  const hub = await browser.newPage();
  await hub.goto('http://127.0.0.1:4650/');
  await hub.frameLocator('iframe').locator('h1').first().waitFor({timeout:8000});
  await hub.locator('#device').selectOption('390px');
  assert.equal((await hub.locator('iframe').boundingBox()).width,390);
  await hub.close();
  for (const width of [1440,390,320]) {
    const context = await browser.newContext({ viewport: {width,height:width===1440?960:844}, locale:'pl-PL' });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    async function check(name) {
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),name+' overflow at '+width);
      if (width!==320) await page.screenshot({path:out+'/'+name+'-'+width+'.png',fullPage:true});
    }
    await page.goto('http://127.0.0.1:4651/demo-account');
    await page.waitForURL('**/pl/');
    await page.getByText('Odrzuć zbędne',{exact:true}).click();
    await check('studio');
    await page.getByRole('button',{name:'Faza 3'}).click();
    assert.equal(await page.getByRole('button',{name:'Faza 3'}).getAttribute('aria-pressed'),'true');
    for (const [port,app,filter,expected] of [[4652,'rondo','7–9','Podanie przez środek'],[4653,'auty','Wysoka','Ściana przy linii']]) {
      await page.goto('http://127.0.0.1:'+port+'/pl/');
      await page.getByText('Odrzucam',{exact:true}).click();
      await page.locator('#results article').first().waitFor();
      await check(app);
      await page.getByRole('button',{name:new RegExp(filter)}).first().click();
      const card = page.locator('#results article');
      assert.equal(await card.count(),1);
      assert.ok((await card.innerText()).includes(expected));
      await card.locator('a').first().click();
      await page.locator('.kit-drill-diagram svg').first().waitFor();
      await check(app+'-detail');
      await page.locator('a[href*="/import/drill"]').first().click();
      await page.waitForURL('**/board');
      await page.getByText(new RegExp(expected)).first().waitFor();
      console.log(app,width,'OK');
    }
    await context.close();
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
