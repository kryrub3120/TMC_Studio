const { chromium } = require('playwright');
const B='http://127.0.0.1:5199';
const now=new Date().toISOString();
const proj=(U,id,name)=>({id,user_id:U,name,description:null,document:{version:'1.0.0',name,createdAt:now,updatedAt:now,currentStepIndex:0,steps:[{id:id+'-s1',name:'',duration:.8,elements:[]}],pitchConfig:{width:1050,height:680,padding:40,gridSize:10}},thumbnail_url:null,is_public:false,is_template:false,version:1,created_at:now,updated_at:now,folder_id:null,tags:['U15'],is_favorite:false,is_pinned:false,position:0});
const ui=(p,f)=>p.evaluate(f);
const store=async(p,code)=>p.evaluate(`(async()=>{const {useUIStore}=await import('/src/store/useUIStore.ts');const {useBoardStore}=await import('/src/store/index.ts');${code}})()`);
const lib=async p=>{if(p.viewportSize().width<500){await p.getByTestId('phone-menu').tap();await p.waitForTimeout(300);await p.getByTestId('phone-menu-panel').getByText(/Biblioteka|Projekty/).first().tap();}else await p.getByRole('button',{name:'Otwórz projekty'}).click();};
const T={
 usun:{go:p=>store(p,`useUIStore.getState().showConfirmModal({title:'Usunąć projekt?',description:'„Pressing wysoki” trafi do kosza. Możesz go przywrócić przez 30 dni.',confirmLabel:'Usuń',cancelLabel:'Anuluj',danger:true,onConfirm(){}})`)},
 usunreal:{go:async p=>{await lib(p);await p.getByTestId('library-expand').click({timeout:2500}).catch(()=>{});await p.getByRole('button',{name:'Akcje projektu Rozgrzewka'}).first().click();await p.waitForTimeout(300);await p.getByRole('menuitem',{name:/Usuń/}).click();}},
 potwierdz:{go:p=>store(p,`useUIStore.getState().showConfirmModal({title:'4-3-3',description:'Obecne ustawienie zawodników zostanie zastąpione.',confirmLabel:'Zastosuj',cancelLabel:'Anuluj',onConfirm(){}})`)},
 wyjscie:{pre:1,go:async p=>{await p.getByTestId('board-viewport').click({position:{x:5,y:5}});await p.waitForTimeout(400);await p.goBack();}},
 link:{plan:'free',go:async p=>{await p.keyboard.press('p');await p.waitForTimeout(400);await p.keyboard.press('Escape');await store(p,`const m=await import('/src/store/usePlaybackStore.ts').catch(()=>null)`);await p.getByTestId('topbar-share').click();await p.getByTestId('share-link-copy').click();await p.getByTestId('share-link-all').click({timeout:20000});await p.getByTestId('links-off').click();}},
 folder:{go:async p=>{await lib(p);await p.getByRole('button',{name:'Nowy folder'}).first().click();}},
 porzadek:{go:async p=>{await lib(p);await p.getByTestId('library-expand').click({timeout:2500}).catch(()=>{});await p.getByRole('button',{name:'Akcje projektu Pressing wysoki'}).first().click();await p.getByRole('menuitem',{name:/Folder i tagi/}).click();}},
 samouczek:{go:async p=>{await lib(p);await p.getByTestId('library-expand').click({timeout:2500}).catch(()=>{});await p.waitForTimeout(500);await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-tour="projects-panel"] button')].find(b=>/jak|samoucz|pomoc|\?/i.test(b.textContent+(b.title||'')+(b.getAttribute('aria-label')||'')));b.click()});}},
 dzien:{go:async p=>{if(p.viewportSize().width<500){await p.getByTestId('phone-menu').tap();await p.getByTestId('phone-menu-new-plan').tap();return}await lib(p);await p.getByTestId('library-new').click();await p.waitForTimeout(300);await p.locator('[data-testid^="create-session"]').first().click();}},
 cwiczenie:{go:async p=>{if(p.viewportSize().width<500){await lib(p);await p.waitForTimeout(400);await p.getByRole('button',{name:'Ćwiczenie',exact:true}).first().tap();await p.waitForTimeout(300);await p.getByTestId('create-exercise-project').tap();return}await lib(p);await p.getByTestId('library-new').click();await p.getByTestId('create-exercise-project').click();}},
 dwie:{go:async p=>{if(p.viewportSize().width<500){await p.getByTestId('phone-menu').tap();await p.getByTestId('phone-menu-new-plan').tap();await p.getByTestId('new-plan-create').tap();await p.waitForTimeout(700)}else{await p.getByTestId('rail-session').click({timeout:2000}).catch(()=>{})} return p.evaluate(`(async()=>{const m=await import('/src/store/sharedPlan.ts');m.useSharedPlanStore.setState({clashes:[{projectId:'x',field:'objectives',mine:'Rozgrzewka 15 min, potem rondo 4 na 2.',theirs:'Rozgrzewka 20 min, bez ronda.'}]})})()`)}},
 logowanie:{guest:1,url:'/board',go:p=>p.keyboard.press('Control+Shift+g')},
 limit:{guest:1,go:async p=>{for(let i=0;i<14;i++){await p.keyboard.press('n');await p.waitForTimeout(250);if(await p.getByRole('dialog').count())break;}}},
 zakup:{url:'/board?checkout=success',go:async p=>{await p.waitForTimeout(1500)}},
 cennik:{plan:'free',url:'/board?upgrade=pro',go:async p=>{await p.waitForTimeout(1500)}},
 pass:{url:'/board?upgrade=team',go:async p=>{await p.route('**/.netlify/functions/create-checkout',r=>r.fulfill({status:409,json:{error:'x',code:'pass_held',currency:'eur',passCycle:'monthly'}}));await p.getByTestId('plan-team').getByRole('button').click();}},
 aktualizacja:{tauri:1,url:'/#/board',go:async p=>{await p.waitForTimeout(1500)}},
 polecenia:{go:p=>store(p,`useUIStore.getState().openCommandPalette()`)},
 pdf:{go:async p=>{if(p.viewportSize().width<500){await p.getByTestId('phone-menu').tap();await p.getByTestId('phone-menu-new-plan').tap();await p.getByTestId('new-plan-create').tap();await p.waitForTimeout(600);await p.getByTestId('plan-add').tap();await p.waitForTimeout(600);await p.getByTestId('plan-source').first().tap();await p.waitForTimeout(900);if(await p.getByTestId('coaching-panel').count())await p.getByTestId('coaching-panel').getByRole('button').first().tap();await p.waitForTimeout(500);await p.getByRole('button',{name:'PDF'}).last().tap();await p.waitForTimeout(3000);return}await p.getByTestId('rail-exercise').click();await p.getByTestId('library-describe').click();await p.getByTestId('rail-add-plan').click();await p.waitForTimeout(600);await p.getByTestId('coaching-popover').getByRole('button',{name:'Zamknij'}).click({timeout:2000}).catch(()=>{});await p.getByTestId('rail-pdf').click();await p.waitForTimeout(3500);}},
};
module.exports={T,B};
async function open(b,name,vp,theme='dark'){
  const t=T[name],U='dev-w-'+name+vp.width;
  const c=await b.newContext({viewport:vp,deviceScaleFactor:vp.width<500?2:1.5,isMobile:vp.width<500,hasTouch:vp.width<500,locale:'pl-PL'});
  const p=await c.newPage();p.setDefaultTimeout(9000);
  await p.addInitScript(({U,plan,guest,projects,theme})=>{ if(!sessionStorage.i){localStorage.clear();sessionStorage.i=1}
    localStorage.setItem('tmc-cookie-consent',JSON.stringify({analytics:false,ts:'e'}));localStorage.setItem('tmc-language','pl');
    localStorage.setItem('tmc-session-guide-seen','1');
    if(!guest){localStorage.setItem('tmc-studio-dev-cloud-user',U);
    localStorage.setItem('tmc-auth',JSON.stringify({state:{isInitialized:true,isMockUser:true,isAuthenticated:true,isPro:plan!=='free',isTeam:plan==='team',user:{id:U,email:'trener@example.com',full_name:'Trener',subscription_tier:plan}},version:0}));
    const k='tmc-studio-dev-cloud-projects-'+U;if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(projects));}
    if(!localStorage.getItem('tmc-ui-settings'))localStorage.setItem('tmc-ui-settings',JSON.stringify({state:{tutorialCompleted:true,clubWelcomeSeen:true,theme,themeMode:theme},version:0}));
  },{U,plan:t.plan||'pro',guest:t.guest,projects:(()=>{const a=[proj(U,'a','Pressing wysoki'),proj(U,'b','Rozgrzewka')];if(name==='pdf'&&vp.width<500)a[1].document.projectType='exercise';return a})(),theme});
  if(t.tauri)await p.addInitScript(()=>{window.__TAURI_INTERNALS__={metadata:{currentWindow:{label:'main'},currentWebview:{label:'main'}},transformCallback:()=>1,invoke:async c=>c.includes('updater|check')?{rid:1,available:true,version:'0.26.0',currentVersion:'0.25.0',body:''}:null}});if(t.pre)await p.goto(B+'/');await p.goto(B+(t.url||'/board'),{waitUntil:'load'});
  await p.getByTestId('board-viewport').waitFor({timeout:30000});await p.waitForTimeout(1200);
  if(!t.url||t.url==='/board'){ await p.keyboard.press('Escape'); await p.waitForTimeout(300);}
  await t.go(p);await p.waitForTimeout(700);
  return {p,c};
}
module.exports.open=open;
if(require.main===module)(async()=>{
  const b=await chromium.launch();
  const names=(process.argv[2]&&process.argv[2]!=='all')?process.argv[2].split(','):Object.keys(T);
  const sizes=(process.argv[3]||'pc,tel').split(',');const theme=process.argv[4]||'dark';
  const jobs=[];for(const n of names)for(const s of sizes)jobs.push([n,s]);
  const run=async()=>{let j;while(j=jobs.shift()){const [n,s]=j;try{const {p,c}=await open(b,n,s==='pc'?{width:1440,height:820}:{width:390,height:844},theme);await p.screenshot({path:`shots/${n}-${s}${theme==='light'?'-l':''}.png`});await c.close();console.log('ok',n,s)}catch(e){console.log('ERR',n,s,e.message.split('\n').slice(0,3).join(' | '))}}};
  await Promise.all([1,2,3,4].map(run));await b.close();
})();
