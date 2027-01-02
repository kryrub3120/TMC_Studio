// Okna "po": te same treści, jeden wzór. Rysowane na żywej aplikacji, na jej kolorach.
const CSS=`
.w-bg{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.6);font-family:Inter,system-ui,sans-serif;color:var(--color-text)}
.w{box-sizing:border-box;display:flex;flex-direction:column;gap:20px;width:100%;max-width:440px;max-height:100%;overflow:auto;padding:28px;border:1px solid var(--color-border);border-radius:20px;background:var(--color-surface);box-shadow:0 25px 50px -12px rgba(0,0,0,.5)}
.w *{box-sizing:border-box}.w h2,.w h3,.w p,.w ol,.w ul{margin:0;padding:0;list-style:none}
.w.q{max-width:400px}.w.l{max-width:480px}
.w h2{font-size:24px;line-height:30px;font-weight:700}.w.q h2{font-size:20px;line-height:26px}
.w p{font-size:15px;line-height:24px;color:var(--color-muted)}.w .hd{display:grid;gap:8px}
.w .row{display:flex;gap:12px}.w .row>*{flex:1}.w .col{display:grid;gap:12px}
.w button{min-height:52px;padding:0 16px;border-radius:12px;border:1px solid var(--color-border);background:var(--color-surface2);color:var(--color-text);font:700 16px/20px Inter,system-ui,sans-serif}
.w button.a{background:var(--color-accent);border-color:var(--color-accent);color:#062016}
.w button.d{background:#DC2626;border-color:#DC2626;color:#fff}
.w button.t{background:none;border:0;min-height:44px;font-size:15px;text-decoration:underline;text-decoration-color:var(--color-accent);text-decoration-thickness:2px;text-underline-offset:5px;font-weight:500}
.w label{display:grid;gap:8px;font-size:14px;font-weight:600}
.w .in{display:flex;align-items:center;gap:8px;height:52px;padding:0 16px;border:1px solid var(--color-border);border-radius:12px;background:var(--color-surface2);font-size:16px;font-weight:400;color:var(--color-muted)}
.w .in.f{outline:2px solid var(--color-accent);outline-offset:-1px}
.w .box{border:1px solid var(--color-border);border-radius:12px;background:var(--color-surface2);padding:16px;display:grid;gap:10px;font-size:15px;line-height:22px}
.w .ok{display:flex;gap:10px}.w .ok:before{content:'';flex:none;width:10px;height:6px;margin-top:6px;border:solid var(--color-accent);border-width:0 0 2.5px 2.5px;transform:rotate(-45deg)}
.w .sw{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}.w .sw i{justify-self:center;width:44px;height:44px;border-radius:50%;border:4px solid var(--color-surface)}.w .sw i.on{box-shadow:0 0 0 2.5px var(--color-text)}
.w .n{display:grid;grid-template-columns:28px 1fr;gap:4px 14px}.w .n b{font-size:16px}.w .n>span{grid-row:span 2;width:28px;height:28px;border-radius:50%;background:var(--color-accent);color:#062016;font-weight:700;font-size:14px;display:grid;place-items:center}.w .n p{line-height:22px}
.w .bar{height:8px;border-radius:9px;background:var(--color-accent)}
.w-x{position:fixed;z-index:9001;right:10px;top:4px;width:48px;height:48px;border-radius:50%;border:1.5px solid #7f93b8;background:#2a3d60;display:grid;place-items:center}
@media(max-width:639px){.w{padding:24px 20px}.w-x{right:6px}.w-bg.top{align-items:flex-start;padding-top:64px}.w-bg.full{padding:0}.w-bg.full .w{max-width:none;height:100%;border:0;border-radius:0;padding-top:64px}.w .sw{gap:4px}.w .sw i{width:40px;height:40px}}
`;
const X='<div class="w-x"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></div>';
const q=(h,p,b,k='')=>`<div class="w-bg"><div class="w q"><div class="hd"><h2>${h}</h2>${p?`<p>${p}</p>`:''}</div>${k}${b}</div></div>`;
const win=(h,p,body,c='',cl='')=>`<div class="w-bg ${c}">${X}<div class="w ${cl}"><div class="hd"><h2>${h}</h2>${p?`<p>${p}</p>`:''}</div>${body}</div></div>`;
const row=(a,b,c='a')=>`<div class="row"><button>${a}</button><button class="${c}">${b}</button></div>`;
const oks=l=>l.map(x=>`<div class="ok">${x}</div>`).join('');
const step=(n,b,t)=>`<div class="n"><span>${n}</span><b>${b}</b><p>${t}</p></div>`;
const cols=['#ef4444','#f97316','#eab308','#22c55e','#3b82f6','#a855f7','#6b7280'];
const HTML={
 usunreal:q('Usunąć „Rozgrzewka”?','Możesz przywrócić projekt przez 7 dni.',row('Anuluj','Usuń','d')),
 potwierdz:q('4-3-3','Obecne ustawienie zawodników zostanie zastąpione.',row('Anuluj','Zastosuj')),
 wyjscie:q('Wyjść z TMC Studio?','Projekt jest zapisany. Znajdziesz go w Bibliotece.','<div class="col"><button class="a">Zostań w TMC Studio</button><button>Wyjdź</button></div>'),
 link:q('Wyłączyć link do „Nowa grafika”?','Strona od razu przestanie działać. Tego nie da się cofnąć: ponowne udostępnienie da nowy adres.',row('Anuluj','Wyłącz','d')),
 zastap:q('Zastąpić obecną grafikę?','Obecna praca zniknie bezpowrotnie.',row('Anuluj','Zastąp','d')),
 dwie:q('To samo pole zmieniliście oboje','Cele sesji: którą wersję zostawić?','<div class="col"><button class="a">Zostaw obie</button><div class="row"><button>Moja</button><button>Ta druga</button></div></div>','<div class="col"><div class="box"><b>Twoja</b>Rozgrzewka 15 min, potem rondo 4 na 2.</div><div class="box"><b>Druga</b>Rozgrzewka 20 min, bez ronda.</div></div>'),
 folder:win('Utwórz folder','',`<label>Nazwa folderu<div class="in f">np. Taktyka, Treningi…</div></label><label>Kolor folderu<div class="sw">${cols.map((c,i)=>`<i class="${i==4?'on':''}" style="background:${c}"></i>`).join('')}</div></label><button class="a">Utwórz folder</button>`,'top'),
 porzadek:win('Folder i tagi','Pressing wysoki',`<label>Folder<div class="in" style="color:var(--color-text);justify-content:space-between">Bez folderu<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg></div></label><label>Tagi<div class="in"><span style="background:color-mix(in srgb,var(--color-accent) 20%,transparent);color:var(--color-text);border-radius:99px;padding:5px 12px;font-size:14px;font-weight:600;white-space:nowrap">U15 ×</span><span style="white-space:nowrap;overflow:hidden">Dodaj tag i naciśnij Enter</span></div></label><button class="a">Gotowe</button>`,'top'),
 cwiczenie:win('Stwórz kompletne ćwiczenie','',step(1,'Dodaj grafikę','Wybierz istniejący rysunek albo wejdź do edytora tablicy i przygotuj nowe ustawienie.')+step(2,'Opisz pracę','Ustal cel, organizację, czas, liczbę zawodników i potrzebny sprzęt.')+step(3,'Zapisz i wykorzystaj','Ćwiczenie zapisuje się automatycznie i jest dostępne w każdej sesji.')+'<button class="a">Zaczynamy</button>','','l'),
 samouczek:win('Narysuj grafikę','Zapisz ustawienie na tablicy jako Grafikę. To będzie wizualna baza ćwiczenia.','<p style="font-size:14px">Krok 1 z 3</p><button class="a">Dalej</button>'),
 limit:win('Osiągnięto limit bez konta','Dodano 5 kroków z 5. Darmowe konto wystarczy, żeby budować dalej i zapisać pracę.',`<div class="bar"></div><div class="box"><b>Co otrzymujesz</b>${oks(['Po 3 grafiki, ćwiczenia i sesje treningowe','10 kroków na projekt','Synchronizacja i kopia zapasowa w chmurze','Eksport PNG'])}</div><div class="col"><button class="a">Kontynuuj za darmo</button><button class="t">Porównaj plany</button></div><p style="font-size:14px">Free zostaje darmowy na zawsze. Bez karty.</p>`),
 zakup:win('Witaj w planie Pro','Płatność się powiodła, a plan jest aktywny.',`<div class="box">${oks(['Nielimitowane projekty','Zapis animacji w 2,5D','Eksport PDF grafiki','Nielimitowane kroki','Priorytetowe wsparcie'])}</div><button class="a">Wróć do tablicy</button>`),
};
// Okna z dużą treścią: zmieniamy tylko ramę prawdziwego okna.
const TWEAK={
 dzien:()=>{const d=document.querySelector('[data-testid=new-plan-day]');const o=d.parentElement;o.style.cssText+='z-index:9000;padding:16px';d.style.cssText+='width:440px;border-radius:20px;padding:'+(innerWidth<640?'24px 20px':'28px');const h=d.querySelector('h2');h.style.cssText='font-size:24px;line-height:30px;font-weight:700;padding:0;margin-bottom:12px';d.querySelector('[data-close]').remove();const b=d.querySelector('[data-testid=new-plan-create]');b.style.cssText='height:52px;border-radius:12px;font-size:16px;font-weight:700;color:#062016;margin-top:20px';window.__x(o)},
 polecenia:()=>{const i=[...document.querySelectorAll('input')].find(i=>/polecenie/.test(i.placeholder));const f=i.closest('.fixed');const c=f.firstElementChild;c.style.borderRadius='20px';i.style.cssText='height:52px;border-radius:12px;font-size:16px;padding:0 16px';i.parentElement.style.padding='16px';f.previousElementSibling.style.background='rgba(0,0,0,.6)';f.querySelectorAll('button').forEach(b=>b.style.minHeight='44px');if(innerWidth<640){f.style.top='64px';c.lastElementChild.style.display='none';f.querySelectorAll('kbd').forEach(k=>k.style.display='none')}window.__x(f.parentElement)},
 pdf:()=>{const d=document.querySelector('[data-testid=session-pdf]');d.style.borderRadius='20px';d.querySelector('[data-close]').remove();const h=d.querySelector('h2');h.style.cssText='font-size:24px;line-height:30px;font-weight:700';h.parentElement.style.cssText='padding:16px 28px';d.querySelectorAll('[data-testid=pdf-save],[data-testid=pdf-print],[data-testid=pdf-print]').forEach(b=>b.style.cssText='min-height:52px;border-radius:12px;font-size:16px;font-weight:700;padding:0 24px;'+(b.dataset.testid=='pdf-save'?'color:#062016':'border:1px solid var(--color-border);margin-left:auto'));const z=d.querySelector('[data-testid=pdf-print]').previousElementSibling;z.style.cssText='min-height:52px;border-radius:12px;font-size:16px;font-weight:700;padding:0 24px;border:1px solid var(--color-border)';d.parentElement.style.background='rgba(0,0,0,.6)';d.lastElementChild.style.padding='16px 28px';d.parentElement.style.zIndex=9000;if(innerWidth<640){d.style.borderRadius='0';h.parentElement.style.padding='16px 20px';d.lastElementChild.style.padding='12px 12px';d.lastElementChild.querySelectorAll('button').forEach(b=>{b.style.padding='0 14px';b.style.whiteSpace='nowrap'})}window.__x(document.body)},
 cennik:()=>{const d=document.querySelector('[data-pricing-layer] [role=dialog]');const o=d.parentElement;if(innerWidth<640){o.style.padding='0';d.style.cssText+='height:100%;border:0;border-radius:0';d.firstElementChild.style.cssText='padding:64px 20px 16px'}else{d.style.borderRadius='20px'}const h=d.querySelector('h2');h.style.cssText='font-size:24px;line-height:30px;font-weight:700';d.querySelectorAll('[data-testid=pricing-scroll] button').forEach(b=>{if(!b.closest('[role=group]'))b.style.cssText+='min-height:52px;border-radius:12px;font-size:16px;font-weight:700'})},
 pass:()=>{const d=document.querySelector('[data-testid=pass-team-warning]');d.style.borderRadius='20px';d.style.padding=innerWidth<640?'24px 20px':'28px';const h=d.querySelector('h2');h.style.cssText='font-size:20px;line-height:26px;font-weight:700';d.querySelectorAll('button').forEach(b=>b.style.cssText='min-height:52px;font-size:16px;font-weight:700')},
 aktualizacja:()=>{const d=[...document.querySelectorAll('[role=dialog]')].pop();d.style.cssText+='width:400px;border-radius:20px;padding:20px';const p=d.querySelectorAll('p');p[0].textContent='Nowa wersja 0.26.0';p[0].style.cssText='font-size:18px;font-weight:700';p[1].textContent='Zainstalujemy ją i otworzymy TMC Studio ponownie.';p[1].style.cssText='font-size:15px;line-height:22px';const b=d.querySelectorAll('button');b[0].textContent='Zainstaluj';b[1].textContent='Później';b[0].parentElement.append(b[1],b[0]);b[0].parentElement.style.cssText='gap:12px;margin:16px 0 0 -48px';b.forEach(x=>x.style.cssText='flex:1;min-height:52px;border-radius:12px;font-size:16px;font-weight:700');b[1].style.background='var(--color-surface2)';b[1].style.color='var(--color-text)'},
};
const HIDE=()=>{document.querySelectorAll('[role=dialog],[role=alertdialog],[aria-labelledby=confirm-modal-title]').forEach(d=>{if(d.closest('[data-testid=show]')===d)return;const o=d.closest('.fixed,.tmc-links-ask,[data-pricing-layer]')||d;o.style.display='none'});document.querySelectorAll('[data-testid=library-tutorial],[class*="z-[200]"]').forEach(e=>e.style.display='none')};
const {chromium}=require('playwright');const {open}=require('./ekrany.cjs');
module.exports={HTML,CSS};
if(require.main===module)(async()=>{
 const b=await chromium.launch();const names=process.argv[2]==='all'?[...Object.keys(HTML).filter(n=>n!=='zastap'),...Object.keys(TWEAK)]:process.argv[2].split(',');
 const theme=process.argv[4]||'dark';const jobs=[];for(const n of names)for(const s of process.argv[3].split(','))jobs.push([n,s]);
 const run=async()=>{let j;while(j=jobs.shift()){const [n,s]=j,sf=(theme==='light'?'-l':'')+'-'+s;try{
  const {p,c}=await open(b,n==='zastap'?'limit':n,s==='pc'?{width:1440,height:820}:{width:390,height:844},theme);
  await p.evaluate(()=>{document.querySelectorAll('.border-dashed').forEach(e=>{if(/DEV TEST/i.test(e.textContent))e.style.display='none'})});
  await p.waitForTimeout(n==='limit'||n==='link'||n==='zakup'?2600:200);
  if(n!=='zastap')await p.screenshot({path:`out/${n}${sf}-dzis.png`});
  await p.addStyleTag({content:CSS});
  await p.addStyleTag({content:'*{backdrop-filter:none!important}'});if(TWEAK[n]){await p.evaluate(X=>{window.__x=h=>h.insertAdjacentHTML('beforeend',X)},X);await p.evaluate(TWEAK[n]);}
  else{await p.evaluate(HIDE);await p.evaluate(h=>document.body.insertAdjacentHTML('beforeend',h),HTML[n]);}
  await p.waitForTimeout(200);await p.screenshot({path:`out/${n}${sf}-po.png`});await c.close();console.log('ok',n,s)}catch(e){console.log('ERR',n,s,e.message.split('\n').slice(0,3).join('|'))}}};
 await Promise.all([1,2,3,4].map(run));await b.close()})();
