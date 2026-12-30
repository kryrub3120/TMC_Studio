import { chromium } from '@playwright/test';
import * as c from '../packages/core/dist/index.js';
import { match, rondo, throwin } from './landing/scenes.mjs';
const out='/tmp/shots', URL0='http://localhost:3111', user='dev-sg';
const P=(team,n,x,y,e={})=>c.createPlayer({position:{x,y},team,number:n,...e});
const A=(t,x,y,x2,y2)=>({...c.createArrow({x,y},t),startPoint:{x,y},endPoint:{x:x2,y:y2}});
const Z=(x,y,w,h,f)=>({...c.createZone({x,y},'rect'),width:w,height:h,fillColor:f});
const now=new Date('2027-01-11T10:00:00+01:00').toISOString();
const proj=(id,name,document)=>({id,user_id:user,name,description:null,document:{...document,name},thumbnail_url:null,is_public:false,is_template:false,version:1,created_at:now,updated_at:now,folder_id:null,tags:[],is_favorite:false,is_pinned:false,position:0});
const el=(name,els)=>{const d=c.createDocument(name);d.steps[0].elements=els;return d};
const game=el('Gra',[Z(210,150,310,380,'#4f7df3'),Z(530,150,310,380,'#ffd60a'),...[[260,200],[470,210],[270,480],[460,470]].map(([x,y],i)=>P('home',i+2,x,y)),...[[340,280],[420,330],[330,400],[620,340]].map(([x,y],i)=>P('away',i+5,x,y)),P('home',9,700,220),P('home',10,780,340),P('home',11,690,470),c.createBall({x:485,y:235}),A('pass',490,220,680,220),A('run',440,330,600,260),A('run',470,460,610,430)]);
const D=[['Rondo 4 na 2',12,'Otwarta pozycja przed przyjęciem.',rondo('pl')],['Gra 4 na 4 w dwóch strefach',18,'Po odbiorze szukamy drugiej strefy.',game],['Aut w ataku',10,'Najpierw miejsce, potem bieg.',throwin('pl')],['Atak 4-3-3',20,'Szukaj trzeciego.',match('pl')]];
const made=D.map(([n,m,,d],i)=>proj('cw-'+(i+1),n,{...d,projectType:'exercise',exerciseDetails:{...c.DEFAULT_EXERCISE_DETAILS,durationMinutes:m,playerCount:['6','11','16','22'][i]}}));
const ex=made.map((p,i)=>({id:'i'+i,projectId:p.id,name:p.name,durationMinutes:D[i][1],notes:D[i][2],previewDocument:p.document}));
const plan=proj('sesja','Trening: atak skrzydłem',{...c.createDocument('Trening'),projectType:'session',sessionPlanDetails:{...c.DEFAULT_SESSION_PLAN_DETAILS,date:'2027-01-11',startTime:'17:30',exercises:ex}});
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
async function open(vp,touch,theme='dark',scale=2,board){
  const ctx=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch,deviceScaleFactor:scale,locale:'pl-PL',timezoneId:'Europe/Warsaw',acceptDownloads:true});
  const page=await ctx.newPage(); page.setDefaultTimeout(12000);
  await page.clock.setFixedTime(new Date('2027-01-11T10:00:00+01:00')).catch(()=>{});
  await page.addInitScript(({user,theme,all,board})=>{
    sessionStorage.setItem('tmc-on-pitch','1');
    localStorage.setItem('tmc-cookie-consent',JSON.stringify({analytics:false,ts:'e2e'}));
    localStorage.setItem('tmc-language','pl');
    localStorage.setItem('tmc-studio-dev-cloud-user',user);
    localStorage.setItem('tmc-studio-dev-cloud-projects-'+user,localStorage.getItem('tmc-studio-dev-cloud-projects-'+user)||JSON.stringify(all));
    if(board)localStorage.setItem('tmc-studio-board',JSON.stringify(board));
    localStorage.setItem('tmc-auth',JSON.stringify({state:{isInitialized:true,isMockUser:true,isAuthenticated:true,isPro:true,isTeam:false,user:{id:user,email:'trener@example.com',full_name:'Trener',subscription_tier:'pro'}},version:0}));
    localStorage.setItem('tmc-ui-settings',JSON.stringify({state:{tutorialCompleted:true,clubWelcomeSeen:true,theme},version:0}));
    Object.defineProperty(navigator,'canShare',{value:undefined});
  },{user,theme,all:[...made,plan],board});
  await page.goto(URL0+'/board');
  await page.getByTestId('board-viewport').waitFor({timeout:40000});
  await page.waitForTimeout(1500);
  return page;
}
const load=async(page,id,step=0,strip=null)=>{await page.evaluate(async({id,step,strip})=>{
  const {useBoardStore}=await import('/src/store/index.ts');const {useUIStore}=await import('/src/store/useUIStore.ts');
  await useBoardStore.getState().loadFromCloud(id);if(strip!==undefined)useUIStore.getState().setBottomStrip(strip);
  for(let i=0;i<step;i++)useBoardStore.getState().nextStep?.();},{id,step,strip});await page.waitForTimeout(1200)};
const clean=p=>p.evaluate(()=>{for(const b of document.querySelectorAll('button'))if(b.textContent.trim()==='Zakończ edycję grafiki')b.style.visibility='hidden';const w=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith('Wzrok we wszystkich'));if(w){let x=w;while(x.parentElement&&x.parentElement.getBoundingClientRect().height<70&&x.parentElement.getBoundingClientRect().width<460)x=x.parentElement;x.style.visibility='hidden'}});
const shot=async(p,n)=>{await clean(p);return p.screenshot({path:`${out}/${n}.png`})};
const PC={width:1440,height:860},TEL={width:390,height:844},IP={width:1180,height:820};
const jobs={
 async ed(){for(const th of['dark','light']){const p=await open(PC,false,th);await load(p,'cw-4',3);await shot(p,'ed-'+th);await p.context().close()}},
 async ses(){for(const th of['dark','light']){const p=await open(PC,false,th);await p.keyboard.press('Shift+T');await p.waitForTimeout(1200);await p.getByTestId('plan-item').nth(1).click();await p.waitForTimeout(1500);await shot(p,'ses-'+th);
   if(th==='dark'){await p.getByTestId('plan-link').click();await p.getByTestId('session-link-create').click();const a=(await p.getByTestId('session-link-url').textContent());await shot(p,'ses-link');
     await p.setViewportSize(TEL);await p.goto(a.startsWith('http')?a.replace(/https?:\/\/[^/]+/,URL0):URL0+a.slice(a.indexOf('/s/')));await p.waitForTimeout(3500);await p.screenshot({path:out+'/link-tel.png'});await p.screenshot({path:out+'/link-tel-full.png',fullPage:true});}
   await p.context().close()}},
 async pdf(){const p=await open({width:1440,height:1900},false);await p.keyboard.press('Shift+T');await p.waitForTimeout(1200);await p.getByTestId('plan-item').nth(1).click();await p.waitForTimeout(800);
   await p.locator('[data-testid="rail-pdf"],[data-testid="plan-pdf"]').first().click();const w=p.getByTestId('session-pdf');await w.waitFor();await p.waitForTimeout(2500);await shot(p,'pdf-win');await w.getByTestId('pdf-page').first().screenshot({path:out+'/pdf-page.png'});await w.getByTestId('pdf-layout-full').click();await p.waitForTimeout(1200);await w.getByTestId('pdf-page').first().screenshot({path:out+'/pdf-full.png'})},
 async tel(){const p=await open(TEL,true);await load(p,'cw-4',2);await shot(p,'tel-ed');await p.getByTestId('open-show').or(p.getByTestId('motion-play')).first().click().catch(()=>{});await p.waitForTimeout(1500);await shot(p,'tel-show')},
 async save(){const p=await open(PC,false);await load(p,'cw-4',3);await p.getByTestId('topbar-save-image').click();await p.waitForTimeout(1800);await shot(p,'save');await p.getByTestId('show-format-pdf').click();await p.waitForTimeout(1500);await shot(p,'save-pdf')},
 async sq(){const p=await open(PC,false);await load(p,'cw-1',1);await p.getByTestId('rail-squad').click();await p.waitForTimeout(1000);await shot(p,'squad');await p.getByTestId('rail-library').click().catch(()=>{});await p.waitForTimeout(1200);await shot(p,'library')},
 async ipad(){const p=await open(IP,true);await load(p,'cw-3',1);await shot(p,'ipad')},
};
await Promise.all(Object.entries(jobs).filter(([n])=>!process.argv[2]||process.argv[2].split(',').includes(n)).map(([n,f])=>f().catch(e=>console.log(n,e.message.slice(0,300)))));
await b.close();
