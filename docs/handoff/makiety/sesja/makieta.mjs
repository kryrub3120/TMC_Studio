/* Makieta sesji: funkcje zwracają HTML wstawiany w działającą aplikację (zrzuty.mjs). To wzór wyglądu, nie kod do wklejenia. */
const I = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ic = {
  x: I('<path d="M5 5l14 14M19 5L5 19"/>'), back: I('<path d="M20 12H5M11 5l-7 7 7 7"/>'),
  up: I('<path d="M12 19V5M6 11l6-6 6 6"/>'), down: I('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  bin: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'), pen: I('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'),
  link: I('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'),
  pdf: I('<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6"/>'), more: I('<path d="M5 6h14M5 12h14M5 18h9"/>'),
  list: I('<path d="M4 5h5v5H4zM4 14h5v5H4zM13 7h7M13 17h7"/>'), next: I('<path d="M9 5l7 7-7 7"/>'), prev: I('<path d="M15 5l-7 7 7 7"/>'),
  out: I('<path d="M13 5h6v6M19 5l-9 9M17 14v5H5V7h5"/>'),
};
const SUB = 'Dziś, pon. 28.12, 18:00–18:56, 56 min';
const x = `<button class="cb" aria-label="Zamknij">${ic.x}</button>`;
const back = (n) => `<button class="cb w">${ic.back}${n}</button>`;
const head = (end, sub = SUB, name = 'Trening <small>Zapisano</small>') => `<div class="hd"><button class="nm"><div><b>${name}</b><span>${sub}</span></div></button>${end}</div>`;
const foot = (phone) => `<div class="ft" ${phone ? 'style="grid-template-columns:repeat(3,1fr)"' : ''}><button>${ic.more}Szczegóły</button>${phone ? '' : `<button>${ic.list}Cała sesja</button>`}<button>${ic.pdf}PDF</button><button>${ic.link}Link do sesji</button></div>`;
const stepper = (m) => `<div class="st"><button aria-label="Mniej">−</button><span>${m} min</span><button aria-label="Więcej">+</button></div>`;
const order = (i, n) => `<button class="sq ${i ? '' : 'off'}" aria-label="Wyżej">${ic.up}</button><button class="sq ${i < n - 1 ? '' : 'off'}" aria-label="Niżej">${ic.down}</button>`;
const del = `<button class="del">${ic.bin}Usuń z sesji</button>`;
const note = (t) => `<div class="nt ${t ? 'f' : ''}">${t || 'Notatka do ćwiczenia'}</div>`;
const edit = (d, i, n) => `<div class="ed"><div class="ln">${stepper(d.min)}${order(i, n)}</div>${note(d.note)}${del}</div>`;
const row = (d, i, end = '') => `<button class="rw"><span class="n">${i + 1}</span><span class="th">${d.svg}</span><span class="tt">${d.name}</span><span class="mn">${d.min} min</span>${end}</button>`;
const add = `<button class="ad">+ Dodaj ćwiczenie</button>`;

export const panel = (drills, on, kind, sub) => kind === 'ipad'
  ? `<aside class="ms ipad">${head(x, sub)}<div class="two"><ol>${drills.map((d, i) => `<li class="${i === on ? 'on' : ''}">${row(d, i)}</li>`).join('')}${add}</ol>${edit(drills[on], on, drills.length)}</div>${foot()}</aside>`
  : `<aside class="ms pc">${head(x, sub)}<ol>${drills.map((d, i) => `<li class="${i === on ? 'on' : ''}">${row(d, i)}${i === on ? edit(d, i, drills.length) : ''}</li>`).join('')}${add}</ol>${foot()}</aside>`;

export const toast = (name, style) => `<div class="ms-toast" style="${style}"><div>Usunięto z sesji: ${name}<span>Ćwiczenie zostaje w bibliotece.</span></div><button>Cofnij</button></div>`;

export const phoneList = (drills) => `<section class="ms tel">${head(back('Tablica'), 'Dziś, pon. 28.12, 18:00–18:56')}<ol style="padding-top:8px">${drills.map((d, i) => `<li class="li2">${row(d, i, `<span style="color:var(--color-muted);display:flex">${ic.next}</span>`)}</li>`).join('')}${add}</ol>
<div style="padding:0 16px 10px"><p>Dotknij ćwiczenia, żeby je obejrzeć, zmienić albo usunąć. Razem 56 min.</p></div>${foot(true)}</section>`;

export const phoneDrill = (drills, on) => { const d = drills[on]; return `<section class="ms tel"><div class="hd" style="padding-left:18px"><b style="flex:1;font-size:16px">${on + 1} z ${drills.length}</b>${back('Sesja')}</div>
<div class="pt">${d.svg}</div><div class="bd" style="padding:14px 12px"><h3 style="font-size:20px">${d.name}</h3><div class="ln">${stepper(d.min)}${order(on, drills.length)}</div>${note(d.note)}<button>${ic.pen}Edytuj rysunek</button><div style="flex:1"></div>${del}</div>
<div class="nx"><button>${ic.prev}Poprzednie</button><button>Następne${ic.next}</button></div></section>`; };

const tg = (t, s, y) => `<div class="tg"><div><b>${t}</b><span>${s}</span></div><i class="sw ${y ? 'y' : ''}"></i></div>`;
export const linkPanel = () => `<aside class="ms pc">${head(back('Sesja'), 'Trening, pon. 28.12', 'Link do sesji')}<div class="bd">
<p>Każdy, kto ma link, zobaczy plan bez logowania: rysunki, nazwy ćwiczeń i minuty.</p>
<div class="url">tmcstudio.app/s/7f3a91c2…</div>
<button class="go" style="min-height:52px">${ic.link}Kopiuj link</button>
<div style="border-top:1px solid var(--color-border);padding-top:12px"><h3>Pokaż też</h3>${tg('Godzina i miejsce', 'Domyślnie widać tylko dzień')}${tg('Notatki do ćwiczeń', 'Twoje uwagi z tej sesji')}${tg('Nazwiska zawodników', 'Bez tego widać same numery')}</div>
<p>Składu, zadań sztabu, celów i obciążeń nie ma w linku nigdy. „Gra 4v4+3” jest z Rondopedii, więc zamiast rysunku będzie tam przycisk do Rondopedii.</p>
<div style="flex:1"></div><div class="ln"><button style="flex:1">Wszystkie linki (3)</button><button style="flex:1" class="del">Wyłącz link</button></div></div></aside>`;

export const publicPage = (drills) => `<section class="ms tel pub"><div class="hd" style="padding:8px 16px"><b style="flex:1;font:400 20px Anton,Impact,sans-serif">TMC STUDIO</b><button style="background:none">Zgłoś</button></div>
<div style="padding:4px 20px 16px"><h3 style="font-size:28px">Trening</h3><p style="font-size:16px">Poniedziałek, 28 grudnia, 56 min</p></div>
${drills.map((d, i) => `<div class="c"><div class="ln" style="margin:4px 0 10px"><b style="flex:1;font-size:17px">${i + 1}. ${d.name}</b><b>${d.min} min</b></div>${d.lib ? `<div style="padding:0 8px"><p>Rysunek i opis są w Rondopedii.</p><a class="b" style="margin-top:10px;width:100%">${ic.out}Otwórz w Rondopedii</a></div>` : `<div class="pt" style="margin:0">${d.svg}</div>`}</div>`).join('')}</section>`;

export const drillLink = (library) => library
  ? `<section class="ms" style="border-radius:18px;padding:16px;gap:12px;flex:none"><h3>Link do ćwiczenia</h3><p>To ćwiczenie jest z Rondopedii, więc wyślij link do jego strony. Swoje poprawki pokażesz filmem albo obrazem.</p><div class="url">rondopedia.com/pl/ronda/gra-4v4-3…</div><button class="go" style="min-height:52px">${ic.link}Kopiuj link do Rondopedii</button></section>`
  : `<section class="ms" style="border-radius:18px;padding:16px;gap:12px;flex:none"><h3>Link do ćwiczenia</h3><p>Każdy, kto ma link, zobaczy animację bez logowania.</p>${tg('Dołącz opis ćwiczenia', 'Cel, organizacja, punkty, progresja')}</section>`;
