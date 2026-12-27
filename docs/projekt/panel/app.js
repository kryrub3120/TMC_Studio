{
const $ = (s, w = document) => w.querySelector(s);
const e = (t) => String(t).replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
const zl = (n) => n.toLocaleString('pl-PL') + ' zł';
const S = { jako: 'ty', dz: 'pulpit', cw: null, f: 'all', wp: null, pr: 'kampanie', sp: 'platnosci', so: 'plan', st: 'ruch', sg: 'all', sd: 28, nk: false, op: 'pdf', pod: false, kn: null, of: null, nowyAmb: false, os: null, okno: null, uwaga: false, nowyKod: false, zaproszenie: false };
const JAKO = {
  ty: ['Ty', ['pulpit', 'cwiczenia', 'social', 'statystyki', 'oferty', 'sprzedaz', 'kluby', 'uzytkownicy', 'newsletter', 'zespol', 'uslugi']],
  autor: ['Marta, autorka', ['cwiczenia']],
  social: ['Ola, socjale', ['social', 'newsletter']],
};
const DZ = { pulpit: 'Pulpit', cwiczenia: 'Ćwiczenia', social: 'Social Media', statystyki: 'Statystyki', oferty: 'Oferty', promocja: 'Promocja', sprzedaz: 'Sprzedaż', kluby: 'Kluby', uzytkownicy: 'Użytkownicy', newsletter: 'Newsletter', zespol: 'Zespół', agenci: 'Agenci', uslugi: 'Usługi', plan: 'Plan wdrożenia' };
const ty = () => S.jako === 'ty';
const cw = (id) => CW.find((c) => c.id === id);
const g = ([t, k]) => `<span class="g ${k}">${t}</span>`;
const lib = (b) => `<span class="lib" style="--k:${BIB[b].k}">${BIB[b].n}</span>`;
const mini = (c) => `<img class="mini" src="img/${c.img}.svg" alt="">`;
const b = (akcja, t, kl = '', x = '') => `<button type="button" class="b ${kl}" data-a="${akcja}" ${x}>${t}</button>`;
const mrr = SPRZ.reduce((s, [, n, c]) => s + n * c, 0);
const liczSpr = () => CW.filter((c) => c.st === 'spr').length;
const liczZg = () => WPISY.filter((w) => w.st === 'zgoda').length;
let zegar;
function powiedz(t) { clearTimeout(zegar); $('.cisza')?.remove(); const d = document.createElement('div'); d.className = 'cisza'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); zegar = setTimeout(() => d.remove(), 3500); }

/* ---------- ekrany ---------- */
const kodyTab = () => `<section class="c"><div class="row"><h2>Kody rabatowe</h2><span class="sp"></span>${b('kod+', 'Nowy kod', 'p')}</div>
${S.nowyKod ? `<form class="col" data-f="kod"><div class="wybory"><label class="f">Kod<input class="in" id="k1" required maxlength="20" value="LUTY2027"></label><label class="f">Zniżka<select class="in" id="k2"><option>10%</option><option selected>20%</option><option>50%</option></select></label><label class="f">Na co<select class="in" id="k3"><option>TMC Studio Pro</option><option>Pass</option><option>Wszystko</option></select></label><label class="f">Ile osób<input class="in" id="k4" type="number" min="1" value="50"></label><label class="f">Ważny do<input class="in" id="k5" type="date" value="2027-02-28"></label></div><div class="row"><button class="b p">Utwórz kod</button>${b('kod-', 'Anuluj')}</div></form>` : ''}
<table class="t st"><thead><tr><th scope="col">Kod</th><th scope="col">Zniżka</th><th scope="col">Na co</th><th scope="col">Użyty</th><th scope="col">Ważny do</th><th></th></tr></thead><tbody>${KODY.map((k, i) => `<tr><th scope="row">${e(k.k)}</th><td data-l="Zniżka">${k.z}</td><td data-l="Na co">${e(k.na)}</td><td data-l="Użyty">${k.u}</td><td data-l="Ważny do">${k.do}</td><td>${k.on ? b(`kod0:${i}`, 'Wyłącz') : g(['Wyłączony', ''])}</td></tr>`).join('')}</tbody></table></section>`;
const E = {
  pulpit() {
    const r = [
      ...CW.filter((c) => c.st === 'spr').map((c) => [`Sprawdź: ${c.t}`, `${c.a}, ${BIB[c.b].n}`, `cw:${c.id}`, 'Sprawdź']),
      ...WPISY.filter((w) => w.st === 'zgoda').map((w) => [`Wpis czeka na zgodę: ${cw(w.c).t}`, `${w.a}, ${DNI[w.d]}, ${w.g}`, `wp:${w.id}`, 'Zobacz']),
      ...ZAP.filter((z) => z.st === 'Nowe').map((z) => [`Zapytanie: ${z.n}`, `${z.dr} drużyn, ${z.d}`, `oferta:${z.id}`, 'Przygotuj ofertę']),
      ...PLAT.filter((p) => p.st === 'er').map((p) => [`Karta odrzucona: ${p.o}`, `${p.p}, ${zl(p.kw)}, ${p.do}`, `os:${p.id}`, 'Otwórz']),
    ];
    return `<h1>Pulpit</h1><div class="d">
<section class="c w7"><h2>Do załatwienia</h2><div>${r.map(([t, m, a, p]) => `<div class="lin"><div><b>${e(t)}</b><div class="mu sm">${e(m)}</div></div>${b(a, p)}</div>`).join('') || '<p class="mu">Nic nie czeka.</p>'}</div></section>
<section class="c w5"><h2>Sprzedaż</h2><div><div class="kv" style="font-size:38px">${zl(mrr)}</div><p class="mu">miesięcznie z aktywnych planów</p></div>${slupki(3)}<div>${b('dz:sprzedaz', 'Cała sprzedaż')}</div></section>
<section class="c w12"><div class="row"><h2>Ruch na stronach, 28 dni</h2><span class="sp"></span>${b('dz:statystyki', 'Statystyki')}</div>${kafle([['Odwiedzający', ...okres(RUCH, 1, 28)], ['Wejścia z Google', ...okres(KLIK, 1, 28)], ['Nowe konta', ...okres(RUCH, .042, 28)]])}</section>
<section class="c w12"><h2>Najbliższe wpisy</h2><div>${WPISY.filter((w) => w.st !== 'zgoda').sort((x, y) => x.d - y.d).slice(0, 4).map(wiersz).join('')}</div></section></div>`;
  },
  cwiczenia() {
    if (S.cw) return cwiczenie(cw(S.cw));
    const l = CW.filter((c) => (S.f === 'all' || c.b === S.f) && (ty() || c.a === 'Marta'));
    return `<div class="row"><h1>Ćwiczenia</h1><span class="sp"></span>${b('nowe', 'Nowe ćwiczenie', 'p')}</div>
<div class="seg" role="group" aria-label="Biblioteka">${[['all', 'Wszystkie'], ...Object.entries(BIB).map(([k, v]) => [k, v.n])].map(([k, n]) => `<button type="button" data-a="f:${k}" aria-pressed="${S.f === k}">${n}</button>`).join('')}</div>
<section class="c"><div>${l.map((c) => `<div class="lin ob"><div>${mini(c)}</div><div><b>${e(c.t)}</b><div class="mu sm">${lib(c.b)} &nbsp;${e(c.a)}${c.ile ? `, wpisy: ${c.ile}` : ''}</div></div>${g(STAN[c.st])}${b(`cw:${c.id}`, ty() && c.st === 'spr' ? 'Sprawdź' : 'Otwórz')}</div>`).join('')}</div></section>`;
  },
  social() {
    if (S.wp) return wpis();
    const z = `<div class="row"><h1>Social Media</h1><span class="sp"></span>${S.so === 'plan' ? b('wybierz', 'Nowy wpis', 'p') : ty() ? b('nk+', 'Dodaj konto', 'p') : ''}</div><div class="seg" role="group" aria-label="Widok">${[['plan', 'Plan tygodnia'], ['kanaly', 'Kanały']].map(([k, n]) => `<button type="button" data-a="so:${k}" aria-pressed="${S.so === k}">${n}</button>`).join('')}</div>`;
    return z + (S.so === 'kanaly' ? kanaly() : `
<section class="c"><h2>Tydzień 28.12–3.01</h2><div class="tyd">${DNI.map((d, i) => { const w = WPISY.filter((x) => x.d === i); return `<div class="dz ${w.length ? '' : 'pusty'}"><h3>${d}</h3>${w.map((x) => `<button type="button" class="wp" data-a="wp:${x.id}"><b>${e(cw(x.c).t)}</b><span class="mu sm">${x.g}, ${x.k.map((k) => KAN[k].n).join(', ')}</span>${g(WST[x.st])}</button>`).join('')}</div>`; }).join('')}</div></section>
<div class="d"><section class="c w7"><h2>Nie było jeszcze na socjalach</h2><div>${CW.filter((c) => c.st === 'web' && !WPISY.some((w) => w.c === c.id)).map((c) => `<div class="lin ob"><div>${mini(c)}</div><div><b>${e(c.t)}</b><div class="mu sm">${lib(c.b)}</div></div>${b(`zrob:${c.id}`, 'Zrób wpis')}</div>`).join('') || '<p class="mu">Każde opublikowane ćwiczenie ma już wpis.</p>'}</div></section>
<section class="c w5"><h2>Wejścia z linków, 30 dni</h2>${paski([['Instagram', 184], ['Facebook', 96], ['X', 41], ['TikTok', 22]])}</section></div>`);
  },
  statystyki() {
    const seg = (k, l, n) => `<div class="seg" role="group" aria-label="${n}">${l.map(([v, t]) => `<button type="button" data-a="${k}:${v}" aria-pressed="${String(S[k]) === String(v)}">${t}</button>`).join('')}</div>`;
    const w = STR[S.sg][1], n = S.sd, moje = (x) => S.sg === 'all' || x[0] === S.sg, sm = (a) => suma(a, w, n);
    const nazwa = (k) => `<span class="mu sm">${STR[k][0]}</span>`;
    const z = `<h1>Statystyki</h1>${seg('st', [['ruch', 'Ruch'], ['google', 'Pozycja w Google'], ['soc', 'Social Media']], 'Widok')}
<div class="filtry">${S.st === 'soc' ? '' : `<label class="f">Strona<select class="in" id="sg">${Object.entries(STR).map(([k, v]) => `<option value="${k}" ${S.sg === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>`}${S.st === 'soc' ? '<span class="mu">Ostatnie 28 dni</span>' : seg('sd', [[7, '7 dni'], [28, '28 dni'], [90, '90 dni']], 'Okres')}</div>`;
    if (S.st === 'soc') return z + `<section class="c"><h2>Konta</h2><table class="t st"><thead><tr><th scope="col">Konto</th><th scope="col">Zasięg</th><th scope="col">Reakcje</th><th scope="col">Wejścia na strony</th></tr></thead><tbody>${SOCS.map(([k, a, c, d]) => `<tr><th scope="row"><b>@${KAN[k].h}</b><div class="mu sm">${KAN[k].siec}</div></th><td data-l="Zasięg">${lp(a)}</td><td data-l="Reakcje">${lp(c)}</td><td data-l="Wejścia">${lp(d)}</td></tr>`).join('')}</tbody></table><p class="mu">Zasięg i reakcje podaje Buffer raz na dobę. Wejścia liczą nasze krótkie linki.</p></section>
<section class="c"><h2>Najlepsze wpisy</h2><div>${CW.filter((c) => c.st === 'web').slice(0, 3).map((c, i) => `<div class="lin ob"><div>${mini(c)}</div><div><b>${e(c.t)}</b><div class="mu sm">zasięg ${lp([1840, 960, 610][i])}, wejścia ${[92, 47, 18][i]}</div></div>${b(`zrob:${c.id}`, 'Zrób podobny')}</div>`).join('')}</div></section>`;
    if (S.st === 'google' && S.sg === 'def') return z + `<section class="c"><h2>Defensopedia nie jest jeszcze w Search Console</h2><p class="mu">Po dodaniu pierwsze dane pokażą się po kilku dniach.</p><div>${b('badanie', 'Dodaj', 'p')}</div></section>`;
    if (S.st === 'google') return z + `<section class="c">${kafle([['Wejścia z Google', ...okres(KLIK, w, n)], ['Wyświetlenia w wynikach', ...okres(KLIK, w * 23, n)], ['Średnia pozycja', '11,4', 'o 1,6 miejsca wyżej', 1]])}${wykres(KLIK, w, n, 'Wejścia z Google dziennie', 3)}</section>
<section class="c"><h2>Do zrobienia</h2><div>${BADANIE.filter(moje).map(([k, t, o, a]) => `<div class="lin"><div><b>${t}</b><div class="mu sm">${STR[k][0]}. ${o}</div></div>${b('badanie', a)}</div>`).join('') || '<p class="mu">Na tej stronie nic nie czeka.</p>'}</div></section>
<section class="c"><h2>Na co nas znajdują</h2><table class="t st"><thead><tr><th scope="col">Fraza</th><th scope="col">Pozycja</th><th scope="col">Zmiana</th><th scope="col">Wejścia</th></tr></thead><tbody>${FRAZY.filter(moje).map(([k, f, u, poz, zm]) => `<tr><th scope="row"><b>${f}</b><div>${nazwa(k)}</div></th><td data-l="Pozycja">${ul(poz)}</td><td data-l="Zmiana">${g(zm > 0 ? [`▲ ${ul(zm)}`, 'ok'] : [`▼ ${ul(-zm)}`, 'er'])}</td><td data-l="Wejścia">${lp(suma(KLIK, u, n))}</td></tr>`).join('') || '<tr><td colspan="4" class="mu">Za mało danych.</td></tr>'}</tbody></table><p class="mu">Dane z Search Console przychodzą z opóźnieniem 2–3 dni.</p></section>`;
    const os = sm(RUCH), kon = Math.round(os * .042), prob = Math.max(1, Math.round(os * .011)), kup = Math.max(1, Math.round(os * .005));
    return z + `<section class="c">${kafle([['Odwiedzający', ...okres(RUCH, w, n)], ['Nowe konta', ...okres(RUCH, w * .042, n)], ['Zakupy', ...okres(RUCH, w * .005, n)]])}${wykres(RUCH, w, n, 'Odwiedzający dziennie', 0)}</section>
<div class="d"><section class="c w6"><h2>Skąd przychodzą</h2>${paski(ZRODLA.map(([x, u]) => [x, u, lp(os * u)]))}</section>
<section class="c w6"><h2>Droga do zakupu</h2>${paski([['Weszli na stronę', os, lp(os)], ['Założyli konto', kon, lp(kon)], ['Zaczęli płacić', prob, lp(prob)], ['Kupili', kup, lp(kup)]])}<p class="mu">Konta liczymy z bazy, a zakupy ze Stripe, więc są dokładne.</p></section>
<section class="c w12"><h2>Najczęściej oglądane</h2><table class="t st"><thead><tr><th scope="col">Strona</th><th scope="col">Gdzie</th><th scope="col">Odwiedzający</th></tr></thead><tbody>${STRONY.filter(moje).map(([k, a, t, u]) => `<tr><th scope="row"><b>${t}</b><div class="mu sm">${a}</div></th><td data-l="Gdzie">${STR[k][0]}</td><td data-l="Odwiedzający">${lp(suma(RUCH, u, n))}</td></tr>`).join('')}</tbody></table></section></div>
<p class="mu">Google Analytics widzi tylko osoby, które zgodziły się na cookies. Prawdziwy ruch jest większy.</p>`;
  },
  oferty: () => S.of ? oferta() : S.pod ? podpis() : `<div class="row"><h1>Oferty</h1><span class="sp"></span>${b('podpis', 'Podpis i stopka')}${b('of+', 'Nowa oferta', 'p')}</div><section class="c"><div>${OF.map((o) => `<div class="lin"><div><b>${e(o.k || 'Bez nazwy')}</b><div class="mu sm">${WZ[o.w].n}, ${JEZ[o.l].toLowerCase()}, ${o.c ? kwota(o.c, o.wal, 'pl') : 'bez ceny'}${o.kiedy ? `. ${o.kiedy}` : ''}</div></div>${g(OST[o.st])}${b(`of:${o.id}`, 'Otwórz')}${o.st === 'wys' ? b(`oftak:${o.id}`, 'Przyjęta', 'p') : ''}${b(`ofkop:${o.id}`, 'Kopiuj')}</div>`).join('')}</div></section>`,
  promocja() {
    if (S.kn) return kreator();
    const z = `<div class="row"><h1>Promocja</h1><span class="sp"></span>${{ kampanie: b('kn', 'Nowa kampania', 'p'), ambasadorzy: b('amb+', 'Dodaj ambasadora', 'p'), projekty: b('proj+', 'Nowy projekt', 'p') }[S.pr] || ''}</div><div class="seg" role="group" aria-label="Widok">${[['kampanie', 'Kampanie'], ['ambasadorzy', 'Ambasadorzy'], ['projekty', 'Nowe projekty']].map(([k, n]) => `<button type="button" data-a="pr:${k}" aria-pressed="${S.pr === k}">${n}</button>`).join('')}</div>`;
    if (S.pr === 'ambasadorzy') return z + `${S.nowyAmb ? `<form class="c" data-f="amb"><h2>Nowy ambasador</h2><div class="wybory"><label class="f">Kto<input class="in" id="an" required placeholder="imię albo nazwa kanału"></label><label class="f">E-mail<input class="in" id="ae" type="email" required></label><label class="f">Kod<input class="in" id="ak" required maxlength="20"></label></div><div class="wybory"><label class="wyb"><input type="radio" name="po" value="Ambasador" checked><span>Ambasador<small>Darmowe Pro i własny kod dla widzów. Bez pieniędzy.</small></span></label><label class="wyb"><input type="radio" name="po" value="Partner"><span>Partner<small>To samo i 20% od wpłat z kodu przez 12 miesięcy, na fakturę lub umowę.</small></span></label></div><p class="uw n">Wpis z kodem to reklama i musi być oznaczony. Zasady wyślemy razem z zaproszeniem.</p><div class="row"><button class="b p">Dodaj i wyślij zaproszenie</button>${b('amb-', 'Anuluj')}</div></form>` : ''}<section class="c"><table class="t st"><thead><tr><th scope="col">Osoba</th><th scope="col">Poziom</th><th scope="col">Kod</th><th scope="col">Wejścia</th><th scope="col">Zakupy</th><th scope="col">Do wypłaty</th><th></th></tr></thead><tbody>${AMB.map((a) => `<tr><th scope="row">${e(a.n)}</th><td data-l="Poziom">${a.po}</td><td data-l="Kod">${e(a.kod)}</td><td data-l="Wejścia">${a.we}</td><td data-l="Zakupy">${a.za}</td><td data-l="Do wypłaty">${a.po === 'Partner' ? zl(a.wy) : 'bez wypłat'}</td><td>${a.wy ? b(`rozlicz:${a.id}`, 'Rozliczone') : ''}</td></tr>`).join('')}</tbody></table><p class="mu">Wypłata rośnie dopiero po 30 dniach od wpłaty, żeby zwroty nie psuły rozliczeń. Przelew robisz sam.</p></section>`;
    if (S.pr === 'projekty') return z + `<p class="mu">Każdy nowy pomysł idzie tą samą drogą. Po czwartym kroku decydujesz, czy budować dalej.</p>${PROJ.map((p, i) => `<section class="c"><div><h2>${e(p.n)}</h2><p class="mu">${e(p.o)}</p></div><ol class="droga szesc">${KROKI.map((t, j) => `<li class="${j < p.k ? 'ok' : j === p.k ? 'te' : ''}">${t}</li>`).join('')}</ol><div>${p.k < 6 ? b(`krok:${i}`, 'Krok zrobiony') : g(['W sprzedaży', 'ok'])}</div></section>`).join('')}`;
    return z + KAMP.map((k) => `<section class="c"><div class="row"><div><h2>${e(k.n)}</h2><span class="mu sm">${GRUPY[k.g].n}, prowadzi ${e(k.kto)}, ${k.od}–${k.do}</span></div><span class="sp"></span>${k.on ? b(`kkon:${k.id}`, 'Zakończ') : g(['Zakończona', ''])}</div><p>„${e(GRUPY[k.g].o)}”</p><div class="k trzy"><div><div class="kv">${k.we}</div><p class="mu">wejść z linku</p></div><div><div class="kv">${k.za}</div><p class="mu">zakupów z kodem</p></div><div><div class="kv">${k.cel}</div><p class="mu">cel zakupów</p></div></div><div class="pas" role="img" aria-label="${k.za} z ${k.cel}"><i style="width:${Math.min(100, k.za / k.cel * 100)}%"></i></div><p class="mu sm">Kod ${e(k.kod)}: ${GRUPY[k.g].z.toLowerCase()}. Gdzie: ${GRUPY[k.g].k}.</p></section>`).join('');
  },
  agenci: () => `<h1>Agenci</h1><p class="mu">Agent ma rolę jak człowiek z zespołu. Szykuje i podpowiada, a wysyła, publikuje i wydaje pieniądze tylko człowiek.</p>
<section class="c"><h2>Czeka na Ciebie</h2><div>${PROP.map((p) => `<div class="lin"><div><b>${e(p.t)}</b><div class="mu sm">${AG.find((a) => a.id === p.ag).n}: ${e(p.o)}</div></div>${b(`prop:${p.id}`, p.po, 'p')}${b(`odrz:${p.id}`, 'Odrzuć')}</div>`).join('') || '<p class="mu">Nic nie czeka.</p>'}</div></section>
<section class="c"><h2>Twoi agenci</h2><div>${AG.map((a) => `<div class="lin"><div><b>${a.n}</b><p>${a.o}</p><div class="mu sm">${a.kiedy}. ${a.nie}.</div></div>${g(a.on ? ['Działa', 'ok'] : ['Wyłączony', ''])}${b(`agent:${a.id}`, a.on ? 'Wyłącz' : 'Włącz')}</div>`).join('')}</div></section>
<section class="c"><h2>Wydatki na AI w tym miesiącu</h2><div class="k"><div><div class="kv">3,40 USD</div><p class="mu">z limitu 20 USD</p></div></div><p class="mu">Po dojściu do limitu agenci stają do końca miesiąca.</p></section>`,
  sprzedaz() {
    const z = `<div class="row"><h1>Sprzedaż</h1></div><div class="seg" role="group" aria-label="Widok">${[['platnosci', 'Płatności'], ['kody', 'Kody rabatowe']].map(([k, n]) => `<button type="button" data-a="sp:${k}" aria-pressed="${S.sp === k}">${n}</button>`).join('')}</div>`;
    if (S.sp === 'kody') return z + kodyTab();
    return z + `<div class="d"><section class="c w5"><div><div class="kv" style="font-size:38px">${zl(mrr)}</div><p class="mu">miesięcznie z aktywnych planów</p></div><div class="k"><div><div class="kv">${SPRZ.reduce((s, x) => s + x[1], 0)}</div><p class="mu">płacących</p></div><div><div class="kv">${PLAT.filter((p) => p.st === 'er').length}</div><p class="mu">nieudana płatność</p></div></div></section><section class="c w7"><h2>Co się sprzedaje</h2>${slupki(6)}</section>
<section class="c w12"><div class="row"><h2>Ostatnie płatności</h2><span class="sp"></span><a href="https://dashboard.stripe.com/" target="_blank" rel="noreferrer">Otwórz Stripe</a></div><table class="t st"><thead><tr><th scope="col">Osoba</th><th scope="col">Plan</th><th scope="col">Stan</th><th scope="col" class="num">Kwota</th><th></th></tr></thead><tbody>${PLAT.map((p) => `<tr><th scope="row">${e(p.o)}</th><td data-l="Plan">${p.p}</td><td>${g([p.n, p.st])} <span class="mu sm">${p.d}</span></td><td class="num" data-l="Kwota">${zl(p.kw)}</td><td class="num">${b(`os:${p.id}`, 'Otwórz')}</td></tr>`).join('')}</tbody></table></section></div>`;
  },
  kluby: () => `<h1>Kluby</h1><section class="c"><h2>Zapytania z cennika</h2><div>${ZAP.map((z) => `<div class="lin"><div><b>${e(z.n)}</b><div class="mu sm">${e(z.kto)}, ${z.dr} drużyn, ${z.tr} trenerów, ${z.d}</div><p>„${e(z.tx)}”</p></div>${g([z.st, z.st === 'Nowe' ? 'wn' : z.st === 'Klient' ? 'ok' : ''])}${z.st === 'Klient' ? '' : b(`oferta:${z.id}`, z.st === 'Nowe' ? 'Przygotuj ofertę' : 'Otwórz ofertę', z.st === 'Nowe' ? 'p' : '')}${z.st === 'Klient' ? '' : b(`klub:${z.id}`, 'Załóż klub', z.st === 'Nowe' ? '' : 'p')}</div>`).join('')}</div></section>
<section class="c"><h2>Kluby</h2><p class="mu">Lista klubów, miejsca i zaproszenia zostają jak dziś. Limity drużyn i sztabów dojdą z wdrożeniem „Team i Klub”.</p></section>`,
  zespol: () => `<div class="row"><h1>Zespół</h1><span class="sp"></span>${b('zapros', 'Daj komuś dostęp', 'p')}</div>
${S.zaproszenie ? `<form class="c" data-f="zapros"><h2>Nowa osoba</h2><label class="f" style="max-width:420px">E-mail<input class="in" type="email" id="ze" required placeholder="imie@klub.pl"></label>${role({ r: ['autor'], b: ['rondo'], id: 'n' })}<div class="row"><button class="b p">Wyślij zaproszenie</button>${b('zapros-', 'Anuluj')}</div></form>` : ''}
${LUDZIE.map((l) => `<section class="c"><div class="row"><div><h2>${e(l.n)}</h2><span class="mu sm">${e(l.e)}</span></div><span class="sp"></span>${b(`edl:${l.id}`, S.os === l.id ? 'Gotowe' : 'Zmień')}</div>${S.os === l.id ? role(l) : `<div class="row" style="gap:6px">${l.r.map((x) => g([ROLE[x][0], 'ok'])).join('')}${l.b.map(lib).join(' ')}</div>`}</section>`).join('')}
<p class="mu">Zwroty, zespół i nadawanie ról masz tylko Ty.</p>`,
  uzytkownicy: () => bez('Użytkownicy', 'Lista kont, droga trenera i ręczne Pro. Dojdzie tylko karta płatności przy osobie, ta sama co w Sprzedaży.'),
  newsletter: () => bez('Newsletter', 'Pisanie i wysyłka. Wysyłka do ludzi jest nadal wyłączona, dopóki nie ustawimy osobnego strumienia w Postmarku.'),
  uslugi: () => bez('Usługi', 'Sprawdzanie stron, bazy, Stripe i maili co 5 minut. Dojdzie wiersz „Wpisy na socjale”.'),
  plan: () => PLAN,
};
const bez = (t, o) => `<h1>${t}</h1><section class="c"><h2>Ten dział zostaje jak dziś</h2><p>${o}</p></section>`;
const lp = (x) => Math.round(x).toLocaleString('pl-PL'), ul = (x) => x.toLocaleString('pl-PL', { minimumFractionDigits: 1 });
const suma = (a, w, n, od = 0) => a.slice(180 - n - od, 180 - od).reduce((x, y) => x + y * w, 0);
const okres = (a, w, n) => { const t = suma(a, w, n), p = suma(a, w, n, n), z = Math.round((t / p - 1) * 100); return [lp(t), `${z >= 0 ? '+' : '−'}${Math.abs(z)}% do poprzednich ${n} dni`, z >= 0]; };
const kafle = (l) => `<div class="k">${l.map(([n, v, z, ok]) => `<div><div class="mu">${n}</div><div class="kv">${v}</div><div class="sm ${ok ? 'wg' : 'wd'}">${z}</div></div>`).join('')}</div>`;
const dzien = (i, op) => new Date(Date.UTC(2026, 11, 27 - op - (179 - i))).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function wykres(a, w, n, tytul, op) {
  const d = a.slice(180 - n).map((x) => Math.round(x * w)), top = Math.max(...d), krok = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((k) => k * 4 >= top) || 500, max = Math.ceil(top / krok) * krok;
  const pt = d.map((v, i) => `${(i / (n - 1)) * 1000},${200 - (v / max) * 200}`).join(' '), os = [0, Math.floor((n - 1) / 2), n - 1].map((i) => dzien(180 - n + i, op));
  const linie = Array.from({ length: Math.round(max / krok) + 1 }, (_, i) => i * krok);
  return `<figure class="wy"><figcaption>${tytul}</figcaption><div class="pole" tabindex="0" role="img" aria-label="${tytul}, od ${Math.min(...d)} do ${top}. Strzałki pokazują kolejne dni." data-w="${d.join()}" data-d="${d.map((_, i) => dzien(180 - n + i, op)).join('|')}" data-m="${max}">${linie.map((v) => `<span class="li" style="bottom:${(v / max) * 100}%"><i>${v}</i></span>`).join('')}<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,200 ${pt} 1000,200"/><polyline points="${pt}"/></svg><span class="kr" hidden></span><span class="kp" hidden></span><span class="dy" hidden></span></div><div class="osx">${os.map((o) => `<span>${o}</span>`).join('')}</div><details><summary>Pokaż liczby</summary><table class="t"><thead><tr><th scope="col">Dzień</th><th scope="col">Liczba</th></tr></thead><tbody>${d.map((v, i) => `<tr><td>${dzien(180 - n + i, op)}</td><td>${v}</td></tr>`).reverse().join('')}</tbody></table></details></figure>`;
}
function wskaz(p, i) {
  const v = p.dataset.w.split(',').map(Number), [kr, kp, dy] = ['.kr', '.kp', '.dy'].map((x) => $(x, p));
  if (i === null) { kr.hidden = kp.hidden = dy.hidden = true; return; }
  i = Math.max(0, Math.min(v.length - 1, i)); p.dataset.i = i;
  const x = (i / (v.length - 1)) * 100, y = (v[i] / p.dataset.m) * 100;
  kr.hidden = kp.hidden = dy.hidden = false; kr.style.left = kp.style.left = x + '%'; kp.style.bottom = y + '%';
  dy.textContent = `${p.dataset.d.split('|')[i]}: ${v[i]}`; dy.style.left = x + '%'; dy.style.transform = `translateX(${x > 80 ? '-100%' : x < 20 ? '0' : '-50%'})`;
}
document.addEventListener('pointermove', (z) => { const p = z.target.closest?.('.pole'); document.querySelectorAll('.pole').forEach((o) => o !== p && o !== document.activeElement && wskaz(o, null)); if (p) { const r = p.getBoundingClientRect(); wskaz(p, Math.round(((z.clientX - r.left) / r.width) * (p.dataset.w.split(',').length - 1))); } });
document.addEventListener('focusin', (z) => z.target.matches?.('.pole') && z.target.matches(':focus-visible') && wskaz(z.target, 1e9));
document.addEventListener('focusout', (z) => z.target.matches?.('.pole') && wskaz(z.target, null));
document.addEventListener('keydown', (z) => { if (z.target.matches?.('.pole') && /^Arrow(Left|Right)$/.test(z.key)) { z.preventDefault(); wskaz(z.target, Number(z.target.dataset.i ?? 0) + (z.key === 'ArrowLeft' ? -1 : 1)); } });
const paski = (l) => { const m = Math.max(...l.map((x) => x[1])); return `<div class="col">${l.map(([n, v, t]) => `<div class="gr" style="grid-template-columns:minmax(96px,170px) minmax(0,1fr) 78px"><span>${n}</span><span><span class="fb" style="display:block;width:${(v / m) * 100}%"></span></span><b class="num">${t ?? v}</b></div>`).join('')}</div>`; };
const slupki = (ile) => paski([...SPRZ].map(([n, a, c]) => [n, a * c, zl(a * c)]).sort((x, y) => y[1] - x[1]).slice(0, ile));
const wiersz = (w) => `<div class="lin ob"><div>${mini(cw(w.c))}</div><div><b>${e(cw(w.c).t)}</b><div class="mu sm">${DNI[w.d]}, ${w.g}, ${w.k.map((k) => KAN[k].n).join(', ')}</div></div>${g(WST[w.st])}</div>`;
const role = (l) => `<div class="wybory" data-l="${l.id}">${Object.entries(ROLE).map(([k, [n, o]]) => `<label class="wyb"><input type="checkbox" data-r="${k}" ${l.r.includes(k) ? 'checked' : ''}><span>${n}<small>${o}</small></span></label>`).join('')}</div><fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;padding:0 0 8px">Biblioteki autora i wydawcy</legend><div class="row" data-l="${l.id}">${Object.entries(BIB).map(([k, v]) => `<label class="wyb"><input type="checkbox" data-bi="${k}" ${l.b.includes(k) ? 'checked' : ''}><span>${v.n}</span></label>`).join('')}</div></fieldset>`;

function cwiczenie(c) {
  const wp = WPISY.filter((w) => w.c === c.id), edyt = c.st === 'szkic' || c.st === 'popr';
  const nr = { szkic: 0, popr: 0, spr: 1, web: wp.length ? 4 : 3 }[c.st];
  const kroki = ['Napisane', 'Sprawdzone', 'Na stronie', 'Na socjalach'].map((t, i) => `<li class="${i < nr ? 'ok' : i === nr ? 'te' : ''}">${t}</li>`).join('');
  let ak = '';
  if (c.buduje) ak = '<p class="uw n" role="status">Strona się odświeża, zwykle kilka minut (tu dwie sekundy).</p>';
  else if (c.st === 'spr') ak = ty() ? (S.uwaga ? `<form class="col" data-f="uwaga"><label class="f">Co poprawić<textarea class="in" id="uw" rows="3" required></textarea></label><div class="row"><button class="b p">Odeślij do autora</button>${b('uwaga-', 'Anuluj')}</div></form>` : `<div class="row">${b('publikuj', `Opublikuj w ${BIB[c.b].n.replace('pedia', 'pedii')}`, 'p')}${b('uwaga', 'Do poprawy')}</div>`) : '<p class="uw n">Czeka na sprawdzenie. Dostaniesz odpowiedź tutaj i mailem.</p>';
  else if (edyt) ak = `${c.uw ? `<p class="uw"><b>Do poprawy:</b> ${e(c.uw)}</p>` : ''}<div class="row">${b('wyslij', 'Wyślij do sprawdzenia', 'p')}${b('zapisz', 'Zapisz szkic')}</div>`;
  else ak = `<p class="uw ok">Na stronie: ${BIB[c.b].u}${c.sl}</p>${ty() ? `<div class="row">${b(`zrob:${c.id}`, wp.length ? 'Zrób kolejny wpis' : 'Zrób z tego wpis', 'p')}</div>` : ''}`;
  const pole = (n, k, r) => edyt ? `<label class="f">${n}${r ? `<textarea class="in" rows="${r}" data-p="${k}">${e(c[k])}</textarea>` : `<input class="in" data-p="${k}" value="${e(c[k])}">`}</label>` : `<div><b>${n}</b><p>${e(c[k]) || '<span class="nic">Brak</span>'}</p></div>`;
  return `<div class="row">${b('cw:', '← Ćwiczenia')}</div><div class="row"><h1>${e(c.t)}</h1>${lib(c.b)}${c.kod && c.st === 'web' ? `<span class="mu">${c.kod}</span>` : ''}</div><ol class="droga">${kroki}</ol>
<div class="d"><section class="c w7"><img class="rys" src="img/${c.img}.svg" alt="Diagram ćwiczenia">${edyt ? `<div>${b('rysuj', 'Rysuj w TMC')}</div>` : ''}</section><section class="c w5">${edyt ? pole('Tytuł', 't') : `<p class="mu">Autor: ${e(c.a)}</p>`}${pole('Cel', 'cel', 2)}${pole('Organizacja', 'o')}${pole('Przebieg', 'kr', 4)}${ak}</section></div>`;
}

function kreator() {
  const k = GRUPY[S.kn.g];
  return `<div class="row">${b('kn-', '← Promocja')}</div><h1>Nowa kampania</h1><section class="c"><h2>Dla kogo</h2><div class="kan">${Object.entries(GRUPY).map(([i, x]) => `<button type="button" data-a="gr:${i}" aria-pressed="${S.kn.g === i}">${x.n}</button>`).join('')}</div></section>
<div class="d"><form class="c w7" data-f="kamp"><h2>Ustawienia</h2><label class="f">Nazwa<input class="in" id="kn1" required value="${k.n}: styczeń"></label><label class="f">Kto prowadzi<select class="in" id="kn2"><option>Ty</option><option>Ola</option><option>Marta</option></select></label><div class="wybory"><label class="f">Kod<input class="in" id="kn3" required maxlength="20" value="${{ trener: 'TRENER', tworca: 'ANIMACJA', sztab: 'SZTAB', klub: 'BEZ-KODU', kurs: 'KURS' }[S.kn.g]}"></label><label class="f">Do kiedy<input class="in" type="date" id="kn4" value="2027-01-31"></label><label class="f">Cel zakupów<input class="in" type="number" min="1" id="kn5" value="10"></label></div><div><button class="b p">Utwórz kampanię</button></div></form>
<section class="c w5"><h2>Podpowiedź dla tej grupy</h2><div><b>Obietnica</b><p>${k.o}</p></div><div><b>Gdzie mówić</b><p>${k.k}</p></div><div><b>Co sprzedajemy</b><p>${k.of}</p></div><div><b>Zachęta</b><p>${k.z}</p></div></section></div>`;
}
const wyrazy = { en: 'angielsku', es: 'hiszpańsku' };
function oferta() {
  const o = S.of, sel = (k, l) => `<select class="in" id="o-${k}" data-os="${k}">${l.map(([v, n]) => `<option value="${v}" ${String(o[k]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`, pole = (k, n, x = '') => `<label class="f">${n}<input class="in" id="o-${k}" data-o="${k}" value="${e(o[k] ?? '')}" ${x}></label>`;
  const zm = o.st === 'wys' || o.st === 'tak';
  return `<div class="row">${b('of-', '← Oferty')}</div><div class="row"><h1>${zm ? 'Oferta' : 'Nowa oferta'}</h1>${g(OST[o.st])}</div>
<div class="d"><form class="c w5" data-f="oferta"><fieldset ${zm ? 'disabled' : ''}>
<div class="f">Język dla klienta<div class="kan">${Object.entries(JEZ).map(([k, n]) => `<button type="button" data-a="ofl:${k}" aria-pressed="${o.l === k}">${n}</button>`).join('')}</div></div>
<label class="f">Rodzaj${sel('w', Object.entries(WZ).map(([k, v]) => [k, v.n]))}</label>
<div class="wybory">${pole('k', 'Klub', 'required maxlength="40"')}${pole('o', 'Powitanie, np. Panie Adamie', 'maxlength="40"')}</div>${pole('e', 'E-mail', 'type="email" required')}
<div class="wybory">${pole('dr', 'Drużyny', 'type="number" min="1"')}${pole('tr', 'Trenerzy', 'type="number" min="1"')}</div>
<div class="wybory trzy">${pole('c', 'Cena', 'type="number" min="1" max="999999" required placeholder="kwota"')}<label class="f">Waluta${sel('wal', [['PLN', 'zł'], ['EUR', 'euro'], ['USD', 'dolar']])}</label><label class="f">Za co${sel('okres', [['rok', 'za rok'], ['mies', 'za miesiąc'], ['raz', 'jednorazowo']])}</label></div>
<div class="wybory"><label class="f">Podatek${sel('vat', [['br', 'brutto, z VAT'], ['ne', 'netto, plus VAT']])}</label>${pole('do', 'Ważna do', 'type="date" required')}</div>
<label class="f">Wstęp po polsku<textarea class="in" id="o-pl" rows="5" maxlength="420" data-ot="pl">${e(o.tx.pl)}</textarea></label>
${o.l === 'pl' ? '' : `<label class="f">To dostanie klient, po ${wyrazy[o.l]}<textarea class="in" id="o-ob" rows="5" maxlength="420" data-ot="${o.l}">${e(o.tx[o.l])}</textarea></label><p class="uw" id="o-zm" ${o.zm ? '' : 'hidden'}>Polski tekst się zmienił. Przetłumacz go ponownie.</p><div>${b('oftl', 'Przetłumacz ponownie')}</div>`}
<div class="f">Co pokazać w ofercie<div class="col">${WZ[o.w].p.pl.map(([a], i) => `<label class="wyb"><input type="checkbox" id="o-p${i}" data-op="${i}" ${o.p[i] ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div></div></fieldset>
${zm ? `<p class="uw ok">${o.kiedy}. Wysłanej oferty nie można zmienić. Zrób kopię.</p><div>${b(`ofkop:${o.id}`, 'Kopiuj do nowej', 'p')}</div>` : `<div class="row"><button class="b p">Sprawdź i wyślij</button>${b('ofzap', 'Zapisz szkic')}</div>`}</form>
<section class="c w7"><div class="row"><h2>Tak zobaczy to klient</h2><span class="sp"></span><div class="seg" role="group" aria-label="Podgląd">${[['pdf', 'PDF'], ['mail', 'Mail']].map(([k, n]) => `<button type="button" data-a="op:${k}" aria-pressed="${S.op === k}">${n}</button>`).join('')}</div></div><div id="podglad">${podgladOf()}</div></section></div>`;
}
const podgladOf = () => S.op === 'pdf' ? `<div class="skala">${kartki(S.of).split('</section>').filter((x) => x.trim()).map((x) => `<div class="ark">${x}</section></div>`).join('')}</div>` : `<dl class="kop"><dt>Od</dt><dd>${e(PODPIS.n[S.of.l])}, ${e(PODPIS.m)}</dd><dt>Do</dt><dd>${e(S.of.e || '…')}</dd><dt>Temat</dt><dd><b>${e(temat(S.of))}</b></dd><dt>Załącznik</dt><dd>${e(plikN(S.of))}</dd></dl><br>${mail(S.of)}`;
function skaluj() { document.querySelectorAll('.skala .ark').forEach((a) => { const k = a.clientWidth / 794; a.style.height = 1123 * k + 'px'; a.firstElementChild.style.transform = `scale(${k})`; }); }
const odswiez = () => { const p = $('#podglad'); if (p) { p.innerHTML = podgladOf(); skaluj(); } };
const nowaOf = (x = {}) => ({ id: 'o' + Date.now(), k: '', o: '', e: '', w: 'klub', l: 'pl', wal: 'PLN', c: '', okres: 'rok', vat: 'br', dr: '', tr: '', p: [1, 1, 1, 1], tx: { ...WZ.klub.w }, od: '2026-12-27', do: '2027-01-15', st: 'szkic', ...x });
function zapiszOf() { const i = OF.findIndex((x) => x.id === S.of.id); i < 0 ? OF.unshift(S.of) : (OF[i] = S.of); }
function podpis() {
  return `<div class="row">${b('podpis-', '← Oferty')}</div><h1>Podpis i stopka</h1><div class="d"><form class="c w7" data-f="podpis"><div class="wybory">${Object.entries(JEZ).map(([k, n]) => `<label class="f">Podpis, ${n.toLowerCase()}<input class="in" id="pd-${k}" required maxlength="50" value="${e(PODPIS.n[k])}"></label>`).join('')}</div><label class="f">Pod nazwiskiem<input class="in" id="pd-f" maxlength="60" value="${e(PODPIS.f)}"></label><div class="wybory"><label class="f">Telefon<input class="in" id="pd-t" value="${e(PODPIS.t)}"></label><label class="f">E-mail<input class="in" id="pd-m" type="email" value="${e(PODPIS.m)}"></label></div><p class="mu">Zmiana działa w nowych ofertach i mailach. Wysłane zostają takie, jakie dostał klient.</p><div><button class="b p">Zapisz</button></div></form><section class="c w5"><h2>Dane firmy w stopce</h2><p>SPORTPREDICTOR sp. z o.o., ul. Marii Curie-Skłodowskiej 12, 50-381 Wrocław, NIP 8982272393</p><p class="mu">Te same, co w regulaminie sklepu.</p></section></div>`;
}
function kanaly() {
  const grupy = Object.entries(SIEC).map(([p, s]) => [p, s, Object.entries(KAN).filter(([, k]) => k.p === p)]), auto = Object.values(KAN).filter((k) => k.on && k.jak === 'samo').length;
  return `${S.nk ? `<form class="c" data-f="konto"><h2>Nowe konto</h2><div class="wybory"><label class="f">Gdzie<select class="in" id="nk1">${Object.entries(SIEC).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select></label><label class="f">Nazwa konta, bez @<input class="in" id="nk2" required pattern="[A-Za-z0-9._\\-]{2,40}" placeholder="np. defensopedia"></label><label class="f">Marka<select class="in" id="nk3"><option>TMC</option><option>Rondopedia</option><option>Throwinpedia</option><option>Defensopedia</option></select></label></div><p class="mu">Potem zalogujesz się w oknie Buffera i zgodzisz na publikowanie. Hasła panel nie widzi.</p><div class="row"><button class="b p">Dodaj konto</button>${b('nk-', 'Anuluj')}</div></form>` : ''}
${auto > 3 ? `<p class="uw">Masz ${auto} kont, które publikują same. Darmowy plan Buffera obejmuje 3. W płatnym płacisz za każde podłączone konto.</p>` : ''}
${grupy.map(([, s, l]) => `<section class="c"><div class="row"><h2>${s.n}</h2><span class="mu sm">${s.jak === 'samo' ? 'Panel publikuje sam' : 'Wklejasz sam, panel przypomina'}</span></div><div>${l.map(([id, k]) => `<div class="lin"><div><b>@${e(k.h)}</b><div class="mu sm">${k.mar}</div></div>${g(k.on ? ['Włączone', 'ok'] : ['Do podłączenia', 'wn'])}<a class="b" href="${s.u}${encodeURIComponent(k.h)}" target="_blank" rel="noreferrer">Otwórz profil</a>${k.on ? b(`wpk:${id}`, 'Nowy wpis') : ''}${ty() ? b(`kon:${id}`, k.on ? 'Wyłącz' : 'Podłącz', k.on ? '' : 'p') : ''}</div>`).join('') || '<p class="mu">Nie ma jeszcze konta.</p>'}</div></section>`).join('')}`;
}

/* ---------- wpis ---------- */
const kanOn = () => Object.entries(KAN).filter(([, k]) => k.on);
const kodL = (c, k) => `tmcstudio.app/r/${(c.sl || 'cwiczenie').slice(0, 28).replace(/-$/, '')}-${k}`;
function nowyWpis(id) {
  const c = cw(id), on = kanOn(), auto = on.filter(([, k]) => k.jak === 'samo').map(([k]) => k), j = 'pl', tx = {}; for (const k in KAN) tx[k] = opis(KAN[k].p, c, kodL(c, k), j, 0);
  if (!on.length) { S.so = 'kanaly'; idz('social'); return powiedz('Najpierw podłącz konto'); }
  const wyb = S.tylko ? [S.tylko] : auto; S.tylko = null;
  S.wp = { c: id, k: wyb, ak: wyb[0] || on[0][0], j, tx, wer: {}, d: 1, g: '18:00' }; idz('social');
}
function wpis() {
  const w = S.wp, c = cw(w.c), K = KAN[w.ak], n = w.tx[w.ak].length, zostalo = K.max - n, wl = w.k.includes(w.ak), stary = w.stary && WPISY.find((x) => x.id === w.stary);
  return `<div class="row">${b('wp-', '← Plan tygodnia')}</div><div class="row"><h1>${stary ? 'Wpis' : 'Nowy wpis'}</h1>${stary ? g(WST[stary.st]) : ''}<span class="mu">z ćwiczenia: ${e(c.t)}</span></div>
<div class="d"><section class="c w7"><div class="f">Język wpisu<div class="kan">${Object.entries(JEZ).map(([k, n]) => `<button type="button" data-a="wj:${k}" aria-pressed="${w.j === k}">${n}</button>`).join('')}</div></div>${w.j !== 'pl' ? '<p class="uw">To ćwiczenie ma na stronie tylko polską wersję, więc link zaprowadzi do polskiego opisu.</p>' : ''}<h2>Gdzie</h2><div class="kan">${Object.entries(KAN).filter(([k, v]) => v.on || w.k.includes(k)).map(([k, v]) => `<button type="button" data-a="ak:${k}" aria-pressed="${w.ak === k}">${v.n}<i>${!w.k.includes(k) ? 'wyłączony' : v.jak === 'samo' ? 'wyjdzie samo' : 'wkleisz sam'}</i></button>`).join('')}</div>
<label class="wyb"><input type="checkbox" data-a="wlacz" ${wl ? 'checked' : ''}><span>Publikuj też tutaj: ${K.n}<small>${K.link}</small></span></label>
${wl ? `<label class="f">Tekst na ${K.n}<textarea class="in" id="tx" rows="9">${e(w.tx[w.ak])}</textarea></label>
<div class="row">${b('ai', 'Zaproponuj inny opis')}${w.k.length > 1 ? b('wszedzie', 'Użyj wszędzie') : ''}<span class="sm ${zostalo < 0 ? '' : 'mu'}" id="lz" style="${zostalo < 0 ? 'color:var(--er);font-weight:700' : ''}">Zostało znaków: ${zostalo}</span></div>
<div class="f">Link, który liczy wejścia<div class="row"><code>${kodL(c, w.ak)}</code>${b('kopl', 'Kopiuj link')}</div></div>
${K.jak === 'recznie' ? `<div class="uw n"><b>${K.siec} wkleisz sam.</b> O ustawionej godzinie przypomnimy na Pulpicie i mailem.</div><div>${b('kopt', 'Kopiuj tekst')}</div>` : ''}` : ''}</section>
<section class="c w5"><h2>Podgląd: ${K.n}</h2><div class="podg"><div class="gl">@${e(K.h)}</div><div class="graf ${K.p === 'x' || K.p === 'fb' ? 'sz' : ''}"><b>${e(w.j !== 'pl' && TLUM[c.id] ? TLUM[c.id][w.j][0] : c.t)}</b><img src="img/${c.img}.svg" alt="Diagram ćwiczenia"><span>${BIB[c.b].n}</span></div><div class="tx" id="pt">${e(w.tx[w.ak])}</div></div></section>
<section class="c w12"><h2>Kiedy</h2><div class="row"><label class="f">Dzień<select class="in" id="wd">${DNI.map((d, i) => `<option value="${i}" ${w.d === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label><label class="f">Godzina<input class="in" type="time" id="wg" value="${w.g}"></label><span class="sp"></span>${ty() ? b('plan', stary?.st === 'zgoda' ? 'Zgadzam się, zaplanuj' : 'Zaplanuj', 'p', w.k.length ? '' : 'disabled') : b('zgoda', 'Wyślij do zgody', 'p', w.k.length ? '' : 'disabled')}</div></section></div>`;
}

/* ---------- okna ---------- */
function okno() {
  const o = S.okno; if (!o) return '';
  const p = o.p && PLAT.find((x) => x.id === o.p), z = o.z && ZAP.find((x) => x.id === o.z);
  const kod = `<label class="f">Kod z telefonu<input class="in" id="kod" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" required placeholder="6 cyfr, tu dowolne"></label>`;
  const tr = {
    osoba: () => `<h2>${e(p.o)}</h2><div><p><b>${p.p}</b>, ${zl(p.kw)}</p><p class="mu">Klient od ${p.od}. ${p.st === 'er' ? 'Karta odrzucona, ' + p.do : 'Opłacone do ' + p.do}.</p></div>${p.k ? `<p class="uw n">${p.k}</p>` : ''}<div class="row">${p.zw ? '' : p.st === 'ok' ? b('zwrot', 'Zwróć pieniądze') : ''}${p.an ? '' : b('anuluj', 'Anuluj plan')}</div><p class="sm mu">Kartę zmienia sam klient. Spory z bankiem i wypłaty są w Stripe.</p><div>${b('zam', 'Zamknij')}</div>`,
    zwrot: () => `<h2>Zwrot: ${e(p.o)}</h2><form class="col" data-f="zwrot"><label class="f">Kwota (najwyżej ${zl(p.kw)})<input class="in" type="number" id="kwz" min="1" max="${p.kw}" value="${p.kw}" required></label><label class="f">Powód<input class="in" id="pow" required value="Odstąpienie w 14 dni"></label><label class="wyb"><input type="radio" name="d" value="1" checked><span>Zakończ dostęp teraz<small>Plan wraca do darmowego, kolejnych opłat nie będzie.</small></span></label><label class="wyb"><input type="radio" name="d" value="0"><span>Zostaw dostęp<small>Plan odnawia się dalej jak dotąd.</small></span></label>${kod}<p class="sm mu">Klient zobaczy pieniądze zwykle po 5–10 dniach roboczych. Prowizja Stripe nie wraca.</p><div class="row"><button class="b p">Zwróć pieniądze</button>${b(`os:${p.id}`, 'Wróć')}</div></form>`,
    anuluj: () => `<h2>Anulować plan: ${e(p.o)}?</h2><form class="col" data-f="anuluj"><p>Dostęp działa do końca opłaconego okresu, kolejnych opłat nie będzie.</p>${kod}<div class="row"><button class="b p">Anuluj plan</button>${b(`os:${p.id}`, 'Wróć')}</div></form>`,
    klub: () => `<h2>Załóż klub</h2><form class="col" data-f="klub"><label class="f">Nazwa<input class="in" required value="${e(z.n)}"></label><label class="f">E-mail opiekuna<input class="in" type="email" required value="opiekun@przyklad.pl"></label><div class="wybory"><label class="f">Trenerzy<input class="in" type="number" min="1" value="${z.tr}"></label><label class="f">Drużyny<input class="in" type="number" min="1" value="${z.dr}"></label></div><label class="f">Umówiona kwota za rok<input class="in" placeholder="wpisz kwotę z oferty"></label><label class="f">Płatność<select class="in"><option>Link do płatności ze Stripe</option><option>Przelew, dostęp nadaję ręcznie</option></select></label><div class="row"><button class="b p">Załóż i wyślij zaproszenie</button>${b('zam', 'Anuluj')}</div></form>`,
    ofwyslij: () => `<h2>Wysłać ofertę?</h2><dl class="kop"><dt>Do</dt><dd><b>${e(S.of.e)}</b></dd><dt>Klub</dt><dd>${e(S.of.k)}</dd><dt>Język</dt><dd>${JEZ[S.of.l]}</dd><dt>Cena</dt><dd>${kwota(S.of.c, S.of.wal, 'pl')}, ${TXT.pl[S.of.okres]}, ${TXT.pl[S.of.vat]}</dd><dt>Ważna do</dt><dd>${dataL(S.of.do, 'pl')}</dd></dl>${S.of.zm && S.of.l !== 'pl' ? '<p class="uw">Polski wstęp jest nowszy niż tłumaczenie.</p>' : ''}<p class="mu">Odpowiedź przyjdzie na ${e(PODPIS.m)}.</p><div class="row">${b('ofwyslij', 'Wyślij', 'p')}${b('zam', 'Wróć')}</div>`,
    wybierz: () => `<h2>Z którego ćwiczenia?</h2><div>${CW.filter((c) => c.st === 'web').map((c) => `<div class="lin ob"><div>${mini(c)}</div><div><b>${e(c.t)}</b><div class="mu sm">${lib(c.b)}</div></div>${b(`zrob:${c.id}`, 'Wybierz')}</div>`).join('')}</div><p class="sm mu">Wpis z animacji albo sam tekst z linkiem zostaje jak dziś.</p><div>${b('zam', 'Anuluj')}</div>`,
  };
  return `<div class="tlo r" style="min-height:0"><div class="okno" role="dialog" aria-modal="true" tabindex="-1">${tr[o.t]()}</div></div>`;
}

/* ---------- rysowanie i kliknięcia ---------- */
function rysuj(gora) {
  $('#jako').innerHTML = 'Patrzysz jako: ' + Object.entries(JAKO).map(([k, [n]]) => `<button type="button" data-a="jako:${k}" aria-pressed="${S.jako === k}">${n}</button>`).join('');
  const licz = { cwiczenia: ty() ? liczSpr() : 0, social: ty() ? liczZg() : 0, kluby: ZAP.filter((z) => z.st === 'Nowe').length, oferty: OF.filter((o) => o.st === 'szkic').length };
  $('#nav').innerHTML = [...JAKO[S.jako][1], '-', ...(ty() ? ['promocja', 'agenci'] : []), 'plan'].map((d) => d === '-' ? '<hr><span class="poz">Na później</span>' : `<button type="button" class="ni" data-a="dz:${d}" ${S.dz === d ? 'aria-current="page"' : ''}>${DZ[d]}${licz[d] ? `<span class="ile">${licz[d]}</span>` : ''}</button>`).join('');
  $('#m').innerHTML = E[S.dz](); $('#nad').innerHTML = okno();
  skaluj(); if (S.okno) $('.okno').focus();
  if (gora) { scrollTo(0, 0); $('#nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
function idz(d) { S.dz = d; S.okno = null; S.uwaga = false; if (d !== 'cwiczenia') S.cw = null; if (d !== 'social') S.wp = null; if (d !== 'promocja') S.kn = null; if (d !== 'oferty') { S.of = null; S.pod = false; } if (d !== 'zespol') S.os = null; if (location.hash.slice(1) !== d) location.hash = d; rysuj(true); }
function kopiuj(t) { navigator.clipboard?.writeText(t).then(() => powiedz('Skopiowane'), () => powiedz('Zaznacz tekst i skopiuj ręcznie')); }
function zapiszWpis(st) {
  const w = S.wp, auto = w.k.filter((k) => KAN[k].jak === 'samo'), recz = w.k.filter((k) => KAN[k].jak !== 'samo');
  if (w.k.some((k) => w.tx[k].length > KAN[k].max)) return powiedz('Tekst jest za długi na jednym z kont');
  const i = WPISY.findIndex((x) => x.id === w.stary); if (i >= 0) WPISY.splice(i, 1);
  const o = { j: w.j, c: w.c, d: w.d, g: w.g, a: S.jako === 'social' ? 'Ola' : 'Ty', tx: w.tx }, id = 'w' + Date.now();
  if (st === 'zgoda') WPISY.push({ ...o, id, k: [...w.k], st }); else { if (auto.length) WPISY.push({ ...o, id, k: auto, st: 'plan' }); if (recz.length) WPISY.push({ ...o, id: id + 'r', k: recz, st: 'recznie' }); }
  S.wp = null; idz('social'); powiedz(st === 'zgoda' ? 'Wysłane do zgody' : 'Zaplanowane');
}
const A = {
  jako(v) { S.jako = v; S.cw = null; S.wp = null; if (S.dz !== 'plan' || v !== 'ty') idz(JAKO[v][1][0]); else rysuj(); },
  dz(v) { S.cw = null; S.wp = null; S.kn = null; S.of = null; idz(v); }, f(v) { S.f = v; rysuj(); },
  cw(v) { S.cw = v || null; idz('cwiczenia'); },
  nowe() { const id = 'n' + Date.now(); CW.unshift({ id, b: S.f === 'all' ? 'rondo' : S.f, t: 'Nowe ćwiczenie', st: 'szkic', a: ty() ? 'Krystian' : 'Marta', img: { rondo: 'R-901', aut: 'A-901', obr: 'D-909' }[S.f] || 'R-901', cel: '', o: '', kr: '', kod: '', sl: '', ile: 0 }); A.cw(id); },
  wyslij() { const c = cw(S.cw); if (!c.cel.trim() || !c.kr.trim()) return powiedz('Uzupełnij cel i przebieg'); c.st = 'spr'; c.uw = ''; rysuj(true); powiedz('Wysłane do sprawdzenia'); },
  zapisz() { powiedz('Szkic zapisany'); }, rysuj() { powiedz('Tu otwiera się tablica TMC Studio, jak dziś'); },
  uwaga() { S.uwaga = true; rysuj(); $('#uw').focus(); }, 'uwaga-'() { S.uwaga = false; rysuj(); },
  publikuj() { const c = cw(S.cw); c.buduje = 1; rysuj(); setTimeout(() => { c.buduje = 0; c.st = 'web'; c.kod ||= { rondo: 'R', aut: 'A', obr: 'D' }[c.b] + '-508'; c.sl ||= c.t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (S.cw === c.id || S.dz !== 'cwiczenia') rysuj(); powiedz('Ćwiczenie jest na stronie'); }, 2000); },
  zrob(v) { S.okno = null; nowyWpis(v); }, wybierz() { S.okno = { t: 'wybierz' }; rysuj(); },
  wp(v) { const x = WPISY.find((w) => w.id === v); nowyWpis(x.c); Object.assign(S.wp, { k: [...x.k], ak: x.k[0], d: x.d, g: x.g, stary: v, tx: x.tx || S.wp.tx, j: x.j || 'pl' }); rysuj(true); }, 'wp-'() { S.wp = null; rysuj(true); },
  ak(v) { S.wp.ak = v; rysuj(); },
  wlacz() { const w = S.wp; w.k = w.k.includes(w.ak) ? w.k.filter((k) => k !== w.ak) : [...w.k, w.ak]; rysuj(); },
  ai() { const w = S.wp, c = cw(w.c); w.wer[w.ak] = ((w.wer[w.ak] || 0) + 1) % 2; w.tx[w.ak] = opis(KAN[w.ak].p, c, kodL(c, w.ak), w.j, w.wer[w.ak]); rysuj(); powiedz('Nowa propozycja. Przeczytaj, zanim zaplanujesz.'); },
  kopl() { kopiuj('https://' + kodL(cw(S.wp.c), S.wp.ak)); }, kopt() { kopiuj(S.wp.tx[S.wp.ak]); },
  plan() { zapiszWpis('plan'); }, zgoda() { zapiszWpis('zgoda'); },
   os(v) { if (S.dz !== 'sprzedaz') idz('sprzedaz'); S.okno = { t: 'osoba', p: v }; rysuj(); },
  zwrot() { S.okno.t = 'zwrot'; rysuj(); }, anuluj() { S.okno.t = 'anuluj'; rysuj(); }, zam() { S.okno = null; rysuj(); },
  'kod+'() { S.nowyKod = true; rysuj(); $('#k1').focus(); }, 'kod-'() { S.nowyKod = false; rysuj(); }, kod0(v) { KODY[v].on = 0; rysuj(); powiedz('Kod wyłączony'); },
  oferta(v) { const z = ZAP.find((x) => x.id === v), byla = OF.find((x) => x.z === v); idz('oferty'); S.of = byla || nowaOf({ z: v, k: z.n, e: 'klub@przyklad.pl', dr: z.dr, tr: z.tr }); rysuj(true); },
  'of+'() { S.of = nowaOf(); rysuj(true); }, 'of-'() { S.of = null; rysuj(true); }, of(v) { S.of = OF.find((x) => x.id === v); S.op = 'pdf'; rysuj(true); },
  ofkop(v) { const o = OF.find((x) => x.id === v); S.of = nowaOf({ ...structuredClone(o), id: 'o' + Date.now(), st: 'szkic', kiedy: '', z: null, od: '2026-12-27', do: '2027-01-15' }); rysuj(true); powiedz('Kopia gotowa do zmiany'); },
  oftak(v) { const o = OF.find((x) => x.id === v); o.st = 'tak'; o.kiedy = 'Przyjęta dzisiaj'; rysuj(); powiedz('Zapisane jako przyjęta'); },
  ofl(v) { const o = S.of; o.l = v; if (v !== 'pl' && o.wal === 'PLN') { o.wal = 'EUR'; o.c = ''; powiedz('Waluta zmieniona na euro, wpisz kwotę'); } rysuj(); },
  oftl() { const o = S.of; if (o.tx.pl === WZ[o.w].w.pl) { o.tx[o.l] = WZ[o.w].w[o.l]; o.zm = 0; rysuj(); powiedz('Przetłumaczone'); } else powiedz('W makiecie tłumaczą się tylko gotowe wzory. W panelu zrobi to AI.'); },
  ofzap() { zapiszOf(); powiedz('Szkic zapisany'); }, op(v) { S.op = v; rysuj(); }, podpis() { S.pod = true; rysuj(true); }, 'podpis-'() { S.pod = false; rysuj(true); },
  ofwyslij() { const o = S.of; o.st = 'wys'; o.kiedy = 'Wysłana dzisiaj'; zapiszOf(); if (o.z) ZAP.find((z) => z.id === o.z).st = 'Oferta wysłana'; S.of = null; S.okno = null; rysuj(true); powiedz('Oferta wysłana'); },
  st(v) { S.st = v; rysuj(); }, sd(v) { S.sd = Number(v); rysuj(); }, badanie() { powiedz('W makiecie to tylko przykład'); },
  so(v) { S.so = v; rysuj(); }, 'nk+'() { S.nk = true; rysuj(); $('#nk2').focus(); }, 'nk-'() { S.nk = false; rysuj(); }, kon(v) { KAN[v].on = KAN[v].on ? 0 : 1; rysuj(); powiedz(KAN[v].on ? 'Konto podłączone' : 'Konto wyłączone'); }, wpk(v) { S.tylko = v; A.wybierz(); },
  wj(v) { const w = S.wp, c = cw(w.c); w.j = v; for (const k in KAN) w.tx[k] = opis(KAN[k].p, c, kodL(c, k), v, w.wer[k] || 0); rysuj(); },
  wszedzie() { const w = S.wp, t = w.tx[w.ak], c = cw(w.c); w.k.forEach((k) => { w.tx[k] = t.replaceAll(kodL(c, w.ak), kodL(c, k)); }); const dl = w.k.filter((k) => w.tx[k].length > KAN[k].max).map((k) => KAN[k].n); rysuj(); powiedz(dl.length ? `Skopiowane. Za długie na: ${dl.join(', ')}` : 'Ten sam tekst jest na wszystkich kontach'); },
  sp(v) { S.sp = v; rysuj(); },
  pr(v) { S.pr = v; rysuj(); }, kn() { S.kn = { g: 'trener' }; rysuj(true); }, 'kn-'() { S.kn = null; rysuj(true); }, gr(v) { S.kn.g = v; rysuj(); },
  kkon(v) { KAMP.find((k) => k.id === v).on = 0; rysuj(); powiedz('Kampania zakończona, kod wyłączony'); },
  'amb+'() { S.nowyAmb = true; rysuj(); $('#an').focus(); }, 'amb-'() { S.nowyAmb = false; rysuj(); }, rozlicz(v) { AMB.find((a) => a.id === v).wy = 0; rysuj(); powiedz('Zapisane jako rozliczone'); },
  'proj+'() { PROJ.unshift({ n: 'Nowy pomysł', k: 0, o: 'Zacznij od jednego zdania: dla kogo i jaki problem rozwiązuje.' }); rysuj(); }, krok(v) { PROJ[v].k++; rysuj(); },
  agent(v) { const a = AG.find((x) => x.id === v); a.on = !a.on; rysuj(); }, odrz(v) { PROP.splice(PROP.findIndex((p) => p.id === v), 1); rysuj(); powiedz('Odrzucone'); },
  prop(v) { const i = PROP.findIndex((p) => p.id === v), p = PROP[i]; PROP.splice(i, 1); if (p.cw) return A.cw(p.cw); if (p.of) return A.oferta(p.of); if (p.idz) return A.dz(p.idz); [['r2', 1], ['d1', 2], ['r2', 4]].forEach(([c, d], n) => WPISY.push({ id: 'g' + Date.now() + n, c, k: ['ig', 'fb'], d, g: '18:00', st: 'plan', a: 'Agent' })); rysuj(); powiedz(p.ok); }, klub(v) { S.okno = { t: 'klub', z: v }; rysuj(); },
  zapros() { S.zaproszenie = true; rysuj(); $('#ze').focus(); }, 'zapros-'() { S.zaproszenie = false; rysuj(); }, edl(v) { S.os = S.os === v ? null : v; rysuj(); },
};
const F = {
  kamp() { const v = (i) => $(i).value; KAMP.unshift({ id: 'k' + Date.now(), n: v('#kn1'), g: S.kn.g, kto: v('#kn2'), kod: v('#kn3').toUpperCase(), od: 'dziś', do: v('#kn4').split('-').reverse().slice(0, 2).join('.'), cel: +v('#kn5'), we: 0, za: 0, on: 1 }); if (S.kn.g !== 'klub') KODY.unshift({ k: v('#kn3').toUpperCase(), z: GRUPY[S.kn.g].z, na: GRUPY[S.kn.g].of, do: v('#kn4').split('-').reverse().join('.'), u: '0', on: 1 }); S.kn = null; S.pr = 'kampanie'; rysuj(true); powiedz('Kampania gotowa: kod, link i wpisy do zatwierdzenia'); },
  amb() { AMB.push({ id: 'a' + Date.now(), n: $('#an').value, po: $('[name=po]:checked').value, kod: $('#ak').value.toUpperCase(), we: 0, za: 0, wy: 0 }); S.nowyAmb = false; rysuj(); powiedz('Zaproszenie wysłane'); },
  oferta() { S.okno = { t: 'ofwyslij' }; rysuj(); },
  podpis() { for (const k in JEZ) PODPIS.n[k] = $('#pd-' + k).value; PODPIS.f = $('#pd-f').value; PODPIS.t = $('#pd-t').value; PODPIS.m = $('#pd-m').value; S.pod = false; rysuj(true); powiedz('Podpis zapisany'); },
  konto() { const p = $('#nk1').value; dodajKonto('n' + Date.now(), p, $('#nk2').value, $('#nk3').value, SIEC[p].jak === 'samo' ? 0 : 1); S.nk = false; rysuj(); powiedz(SIEC[p].jak === 'samo' ? 'Konto dodane, teraz je podłącz' : 'Konto dodane'); },
  uwaga() { const c = cw(S.cw); c.uw = $('#uw').value; c.st = 'popr'; S.uwaga = false; A.cw(''); powiedz('Odesłane do autora'); },
  kod() { KODY.unshift({ k: $('#k1').value.toUpperCase(), z: $('#k2').value, na: $('#k3').value, do: $('#k5').value.split('-').reverse().join('.'), u: `0 z ${$('#k4').value}`, on: 1 }); S.nowyKod = false; rysuj(); powiedz('Kod działa od razu'); },
  zwrot() { const p = PLAT.find((x) => x.id === S.okno.p), kw = +$('#kwz').value, kon = $('[name=d]:checked').value === '1'; p.zw = 1; p.an = kon; p.n = kw < p.kw ? 'Zwrot części' : 'Zwrot'; p.st = ''; p.k = `Zwrócono ${zl(kw)}. ${kon ? 'Dostęp zakończony.' : 'Dostęp działa dalej.'}`; S.okno = null; rysuj(); powiedz(`Zwrot ${zl(kw)} zlecony`); },
  anuluj() { const p = PLAT.find((x) => x.id === S.okno.p); p.an = 1; p.k = 'Plan anulowany, działa do końca opłaconego okresu.'; S.okno = null; rysuj(); powiedz('Plan anulowany'); },
  klub() { ZAP.find((z) => z.id === S.okno.z).st = 'Klient'; S.okno = null; rysuj(); powiedz('Klub założony, zaproszenie wysłane'); },
  zapros() { const m = $('#ze').value; const f = $('[data-f=zapros]'); LUDZIE.push({ id: 'l' + Date.now(), n: m.split('@')[0], e: m, r: [...f.querySelectorAll('[data-r]:checked')].map((x) => x.dataset.r), b: [...f.querySelectorAll('[data-bi]:checked')].map((x) => x.dataset.bi) }); S.zaproszenie = false; rysuj(); powiedz('Zaproszenie wysłane, działa 7 dni'); },
};
document.addEventListener('click', (z) => { const t = z.target.closest('[data-a]'); if (!t || t.disabled || t.type === 'checkbox') return; const i = t.dataset.a.indexOf(':'); i < 0 ? A[t.dataset.a]() : A[t.dataset.a.slice(0, i)](t.dataset.a.slice(i + 1)); });
document.addEventListener('submit', (z) => { z.preventDefault(); F[z.target.dataset.f]?.(); });
document.addEventListener('change', (z) => { const t = z.target; if (t.dataset.a === 'wlacz') return A.wlacz(); if (t.id === 'sg') { S.sg = t.value; return rysuj(); } if (t.dataset.os) { const o = S.of; o[t.dataset.os] = t.value; if (t.dataset.os === 'w') { o.tx = { ...WZ[t.value].w }; o.okres = WZ[t.value].okres; o.p = [1, 1, 1, 1]; o.zm = 0; return rysuj(); } return odswiez(); } if (t.dataset.op) { S.of.p[t.dataset.op] = t.checked ? 1 : 0; return odswiez(); } if (t.id === 'wd') S.wp.d = +t.value; if (t.id === 'wg') S.wp.g = t.value; const l = LUDZIE.find((x) => x.id === t.closest('[data-l]')?.dataset.l); if (l) { const k = t.dataset.r ? 'r' : 'b', v = t.dataset.r || t.dataset.bi; l[k] = t.checked ? [...l[k], v] : l[k].filter((x) => x !== v); } });
document.addEventListener('input', (z) => { const t = z.target; if (t.dataset.o) { S.of[t.dataset.o] = t.value; odswiez(); } if (t.dataset.ot) { S.of.tx[t.dataset.ot] = t.value; S.of.zm = t.dataset.ot === 'pl' ? 1 : 0; const n = $('#o-zm'); if (n) n.hidden = !S.of.zm; odswiez(); } if (t.dataset.p) cw(S.cw)[t.dataset.p] = t.value; if (t.id === 'tx') { S.wp.tx[S.wp.ak] = t.value; $('#pt').textContent = t.value; const n = KAN[S.wp.ak].max - t.value.length; $('#lz').textContent = `Zostało znaków: ${n}`; $('#lz').style.color = n < 0 ? 'var(--er)' : ''; } });
document.addEventListener('keydown', (z) => { if (z.key === 'Escape' && S.okno) A.zam(); });
addEventListener('hashchange', () => { const d = location.hash.slice(1) || 'pulpit'; if (d !== S.dz && E[d]) { S.jako = JAKO[S.jako][1].includes(d) || ['plan'].includes(d) ? S.jako : 'ty'; idz(d); } });
addEventListener('resize', skaluj);
const st = location.hash.slice(1); S.dz = E[st] ? st : 'pulpit'; rysuj();
}
