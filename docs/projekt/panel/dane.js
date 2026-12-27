/* Zmyślone dane makiety. Diagramy to przykłady z repo (content/samples). */
const BIB = {
  rondo: { n: 'Rondopedia', k: '#ff572c', u: 'rondopedia.com/pl/ronda/' },
  aut: { n: 'Throwinpedia', k: '#235bea', u: 'throwinpedia.com/pl/auty/' },
  obr: { n: 'Defensopedia', k: '#7a3ff2', u: 'defensopedia.com/pl/cwiczenia/' },
};
const STAN = { szkic: ['Szkic', ''], spr: ['Do sprawdzenia', 'wn'], popr: ['Do poprawy', 'er'], web: ['Na stronie', 'ok'] };
const CW = [
  { id: 'r1', b: 'rondo', t: 'Rondo 4+1v2 z jokerem w środku', st: 'spr', a: 'Marta', img: 'R-902', cel: 'Podanie między liniami i skanowanie przed przyjęciem.', o: '7 zawodników, 10 × 10 m', kr: 'Czterech gra po bokach, joker w środku. Punkt za podanie przez środek.', kod: 'R-507', sl: 'rondo-4-1v2-z-jokerem', ile: 0 },
  { id: 'a1', b: 'aut', t: 'Aut wysoki: długi wrzut na bliższy słupek', st: 'spr', a: 'Piotr', img: 'A-904', cel: 'Wejście na bliższy słupek i zebranie drugiej piłki.', o: '9 zawodników, pole karne', kr: 'Dwóch blokuje, jeden wbiega na bliższy słupek, dwóch czeka na odbitą piłkę.', kod: 'A-504', sl: 'aut-wysoki-dlugi-wrzut', ile: 0 },
  { id: 'd1', b: 'obr', t: '1v1 w bocznym sektorze', st: 'web', a: 'Marta', img: 'D-909', cel: 'Ustawienie ciała i zamknięcie drogi do środka.', o: '2 zawodników, 15 × 10 m', kr: 'Obrońca startuje bokiem i kieruje rywala do linii.', kod: 'D-503', sl: '1v1-w-bocznym-sektorze', ile: 1 },
  { id: 'r2', b: 'rondo', t: 'Rondo 4v1 na rozgrzewkę', st: 'web', a: 'Krystian', img: 'R-901', cel: 'Rytm podań i pierwszy kontakt.', o: '5 zawodników, 8 × 8 m', kr: 'Czterech na bokach, jeden w środku. Zmiana po przechwycie.', kod: 'R-501', sl: 'rondo-4v1-na-rozgrzewke', ile: 3 },
  { id: 'd2', b: 'obr', t: 'Obrona pola karnego: dośrodkowanie i wycofanie', st: 'popr', a: 'Piotr', img: 'D-907', cel: 'Krycie w polu i wyjście do wycofanej piłki.', o: '10 zawodników, pole karne', kr: 'Dośrodkowanie z boku, potem wycofanie na 16. metr.', kod: '', sl: '', uw: 'Dopisz, kto wychodzi do wycofanej piłki.', ile: 0 },
  { id: 'a2', b: 'aut', t: 'Aut przy własnym polu karnym: do tyłu', st: 'szkic', a: 'Marta', img: 'A-901', cel: '', o: '5 zawodników, własna tercja', kr: '', kod: '', sl: '', ile: 0 },
];
const SIEC = {
  ig: { n: 'Instagram', max: 2200, jak: 'samo', link: 'Link w opisie nie jest klikalny. Prowadzi strona tmcstudio.app/ig z bio.', u: 'https://www.instagram.com/' },
  fb: { n: 'Facebook', max: 5000, jak: 'samo', link: 'Link jest klikalny.', u: 'https://www.facebook.com/' },
  x: { n: 'X', max: 280, jak: 'samo', link: 'Link jest klikalny.', u: 'https://x.com/' },
  tt: { n: 'TikTok', max: 2200, jak: 'recznie', link: 'TikTok potrzebuje filmu. Przypomnimy o porze, tekst i film czekają gotowe.', u: 'https://www.tiktok.com/@' },
  yt: { n: 'YouTube', max: 5000, jak: 'recznie', link: 'YouTube potrzebuje filmu.', u: 'https://www.youtube.com/@' },
};
/* Konta: każde ma swoją sieć. KAN trzyma to, czego potrzebuje wpis. */
const KAN = {};
const dodajKonto = (id, p, h, mar, on) => { KAN[id] = { ...SIEC[p], p, h, mar, on, siec: SIEC[p].n, n: `${SIEC[p].n}${mar === 'TMC' ? '' : ' ' + mar}` }; };
dodajKonto('ig', 'ig', 'tacticsmadeclear', 'TMC', 1);
dodajKonto('igr', 'ig', 'rondopedia', 'Rondopedia', 1);
dodajKonto('igt', 'ig', 'throwinpedia', 'Throwinpedia', 0);
dodajKonto('x', 'x', 'TMCstudio', 'TMC', 1);
dodajKonto('tt', 'tt', 'tacticsmadeclear', 'TMC', 1);
const TLUM = {
  r1: { en: ['4+1v2 rondo with a joker in the middle', 'Passing between the lines and scanning before receiving.', '7 players, 10 × 10 m'], es: ['Rondo 4+1 contra 2 con comodín en el centro', 'Pase entre líneas y mirar antes de recibir.', '7 jugadores, 10 × 10 m'] },
  r2: { en: ['4v1 rondo to warm up', 'Passing rhythm and first touch.', '5 players, 8 × 8 m'], es: ['Rondo 4 contra 1 para calentar', 'Ritmo de pase y primer control.', '5 jugadores, 8 × 8 m'] },
  a1: { en: ['High throw-in: long throw to the near post', 'Attacking the near post and winning the second ball.', '9 players, penalty area'], es: ['Saque de banda alto: envío largo al primer palo', 'Atacar el primer palo y ganar la segunda jugada.', '9 jugadores, área'] },
  d1: { en: ['1v1 in the wide area', 'Body position and closing the way inside.', '2 players, 15 × 10 m'], es: ['1 contra 1 en banda', 'Perfil corporal y cerrar el camino hacia dentro.', '2 jugadores, 15 × 10 m'] },
};
const SL = {
  pl: { bio: 'Pełny opis i wersje trudniejsze: link w bio.', tag: '#trening #pilkanozna #trener', wst: 'Trenerze, sprawdź to na najbliższym treningu.', cal: 'Diagram, wskazówki i trudniejsze wersje:' },
  en: { bio: 'Full description and progressions: link in bio.', tag: '#soccer #football #coaching', wst: 'Coach, try this in your next session.', cal: 'Diagram, coaching points and progressions:' },
  es: { bio: 'Descripción completa y progresiones: enlace en la bio.', tag: '#futbol #entrenador #entrenamiento', wst: 'Entrenador, pruébalo en tu próxima sesión.', cal: 'Diagrama, claves y progresiones:' },
};
function opis(p, c, l, j, w) {
  const t = j !== 'pl' && TLUM[c.id] ? TLUM[c.id][j] : [c.t, c.cel, c.o], s = SL[j];
  if (p === 'x') return w ? `${s.wst}\n\n${t[0]}\n${l}` : `${t[0]}\n\n${t[1]}\n${l}`;
  if (p === 'tt') return w ? `${s.wst} ${t[0]}. ${s.tag}` : `${t[0]}. ${t[1]} ${s.tag}`;
  if (p === 'ig') return w ? `${s.wst}\n\n${t[0]}\n${t[2]}.\n\n${s.bio}\n\n${s.tag}` : `${t[0]}\n\n${t[1]}\n${t[2]}.\n\n${s.bio}\n\n${s.tag}`;
  return w ? `${s.wst}\n\n${t[0]}\n${l}` : `${t[0]}\n\n${t[1]} ${t[2]}.\n\n${s.cal}\n${l}`;
}
const DNI = ['Pon. 28', 'Wt. 29', 'Śr. 30', 'Czw. 31', 'Pt. 1', 'Sob. 2', 'Niedz. 3'];
const WPISY = [
  { id: 'w1', c: 'r2', k: ['ig', 'igr', 'x'], d: 0, g: '18:00', st: 'plan', a: 'Ola' },
  { id: 'w2', c: 'd1', k: ['ig', 'x'], d: 2, g: '18:00', st: 'zgoda', a: 'Ola' },
  { id: 'w3', c: 'r2', k: ['tt'], d: 4, g: '12:00', st: 'recznie', a: 'Ola' },
];
const WST = { plan: ['Wyjdzie samo', 'ok'], zgoda: ['Czeka na zgodę', 'wn'], recznie: ['Wkleisz sam', ''], blad: ['Nie wyszło', 'er'] };
const SPRZ = [['TMC Studio Pro', 34, 29], ['TMC Studio Team', 6, 99], ['Pass (wszystkie biblioteki)', 11, 49], ['Rondopedia Premium', 9, 19], ['Throwinpedia Premium', 5, 19], ['Defensopedia Premium', 3, 19]];
const PLAT = [
  { id: 'p1', o: 'Jan Przykładowy', p: 'TMC Studio Pro', kw: 29, d: '26.12', st: 'ok', n: 'Zapłacone', od: '26.10.2026', do: '26.01.2027' },
  { id: 'p2', o: 'Anna Testowa', p: 'Pass', kw: 49, d: '25.12', st: 'er', n: 'Karta odrzucona', od: '25.09.2026', do: 'ponowna próba 29.12' },
  { id: 'p3', o: 'Tomasz Wzorowy', p: 'Rondopedia Premium', kw: 190, d: '22.12', st: 'ok', n: 'Zapłacone', od: '22.12.2026', do: '22.12.2027' },
  { id: 'p4', o: 'KS Przykład', p: 'TMC Studio Team', kw: 99, d: '20.12', st: 'ok', n: 'Zapłacone', od: '20.11.2026', do: '20.01.2027' },
];
const KODY = [{ k: 'START2027', z: '20% na 3 miesiące', na: 'TMC Studio Pro', do: '31.01.2027', u: '6 z 50', on: 1 }, { k: 'KURS-ZIMA', z: '50% na 3 miesiące', na: 'TMC Studio Pro', do: '15.03.2027', u: '11 z 25', on: 1 }];
const ZAP = [
  { id: 'z1', n: 'Akademia Przykład', kto: 'Adam, koordynator', dr: 8, tr: 14, st: 'Nowe', d: 'dzisiaj 10:20', tx: 'Mamy 8 drużyn, chcemy wspólną bazę ćwiczeń.' },
  { id: 'z2', n: 'UKS Wzorowy', kto: 'Ewa, dyrektor', dr: 4, tr: 6, st: 'Oferta wysłana', d: '22.12', tx: 'Proszę o cenę za rok.' },
];
const ROLE = {
  autor: ['Autor ćwiczeń', 'Pisze i rysuje w wybranych bibliotekach. Wysyła Tobie do sprawdzenia.'],
  wydawca: ['Wydawca', 'Sprawdza ćwiczenia innych i publikuje je bez Ciebie, w wybranych bibliotekach.'],
  social: ['Social media', 'Przygotowuje i planuje wpisy. Bez Twojej zgody nic nie wychodzi, chyba że na to pozwolisz.'],
  obsluga: ['Obsługa', 'Widzi użytkowników, nadaje Pro, prosi Cię o zwrot. Nie widzi przychodu.'],
  sprzedaz: ['Sprzedaż', 'Widzi płatności, zapytania klubów i kody rabatowe. Nie robi zwrotów.'],
  newsletter: ['Newsletter', 'Pisze i wysyła. Nie widzi adresów.'],
  podglad: ['Podgląd', 'Widzi pulpit i usługi. Niczego nie zmienia, bez kwot.'],
};
const LUDZIE = [
  { id: 'l1', n: 'Marta', e: 'marta@przyklad.pl', r: ['autor'], b: ['rondo', 'aut', 'obr'] },
  { id: 'l2', n: 'Piotr', e: 'piotr@przyklad.pl', r: ['autor', 'wydawca'], b: ['aut', 'obr'] },
  { id: 'l3', n: 'Ola', e: 'ola@przyklad.pl', r: ['social', 'newsletter'], b: [] },
];
