/* Promocja, ambasadorzy, projekty, agenci i oferty. Dane zmyślone. */
const GRUPY = {
  trener: { n: 'Trener drużyny', o: 'Gotowy trening na jutro, wydrukowany na jednej kartce', k: 'Biblioteki, Instagram, grupy trenerów', of: 'TMC Studio Pro albo Pass', z: '20% na 3 miesiące' },
  tworca: { n: 'Analityk i twórca', o: 'Animacja akcji gotowa do publikacji w kilka minut', k: 'X, Instagram, ambasadorzy', of: 'TMC Studio Pro (zapis 2,5D)', z: '20% na 3 miesiące' },
  sztab: { n: 'Sztab do 5 trenerów', o: 'Jeden plan treningu, który widzi cały sztab', k: 'Trenerzy, którzy już mają Pro', of: 'TMC Studio Team', z: 'Pierwszy miesiąc za pół ceny' },
  klub: { n: 'Klub i akademia', o: 'Wspólna baza ćwiczeń dla wszystkich drużyn', k: 'Polecenie, pokaz, cennik z zapytaniem', of: 'Klub, wycena', z: 'Bez kodu, cena w ofercie' },
  kurs: { n: 'Kursy i szkolenia', o: 'Konspekty na zaliczenie i na pierwszą drużynę', k: 'Wykładowcy i organizatorzy kursów', of: 'TMC Studio Pro', z: 'Kod grupowy: 3 miesiące za pół ceny' },
};
const KAMP = [
  { id: 'k1', n: 'Pierwsi trenerzy', g: 'trener', kto: 'Ty', kod: 'START2027', od: '4.01', do: '31.01', cel: 10, we: 212, za: 6, on: 1 },
  { id: 'k2', n: 'Animacje kolejki', g: 'tworca', kto: 'Ola', kod: 'KOLEJKA', od: '11.01', do: '28.02', cel: 15, we: 148, za: 3, on: 1 },
  { id: 'k3', n: 'Kurs trenerski, grupa zimowa', g: 'kurs', kto: 'Ty', kod: 'KURS-ZIMA', od: '15.01', do: '15.03', cel: 25, we: 31, za: 11, on: 1 },
];
const AMB = [
  { id: 'a1', n: 'Tomek, trener U15', po: 'Ambasador', kod: 'TOMEK', we: 96, za: 4, wy: 0 },
  { id: 'a2', n: 'Kanał „Taktyka w minutę”', po: 'Partner', kod: 'MINUTA', we: 341, za: 12, wy: 226 },
];
const KROKI = ['Dla kogo i jaki problem', 'Strona z zapisem na listę', '10 rzeczy za darmo', '10 osób próbuje', 'Decyzja: budujemy czy zamykamy', 'Cena i sprzedaż'];
const PROJ = [{ n: 'Defensopedia', k: 2, o: 'Biblioteka ćwiczeń obronnych' }];
const AG = [
  { id: 'g1', n: 'Redaktor', o: 'Czyta nowe ćwiczenie przed Tobą: braki, język, wymiary. Szykuje wersję angielską i hiszpańską.', kiedy: 'Gdy autor wyśle ćwiczenie', nie: 'Nie publikuje', on: 1 },
  { id: 'g2', n: 'Socjale', o: 'Z opublikowanych ćwiczeń układa propozycje wpisów na tydzień.', kiedy: 'Niedziela, 18:00', nie: 'Nie wysyła bez zgody', on: 1 },
  { id: 'g3', n: 'Sprzedaż', o: 'Do zapytania klubu pisze szkic odpowiedzi i oferty.', kiedy: 'Gdy przyjdzie zapytanie', nie: 'Nie ustala ceny i nie wysyła', on: 1 },
  { id: 'g4', n: 'Analityk', o: 'Mówi, która kampania działa, która nie, i proponuje jedną zmianę.', kiedy: 'Poniedziałek, 7:00', nie: 'Widzi same liczby, bez nazwisk', on: 1 },
  { id: 'g5', n: 'Strażnik', o: 'Pilnuje nieudanych płatności, usług i wpisów, które nie wyszły.', kiedy: 'Co 5 minut, bez AI', nie: 'Tylko zgłasza', on: 1 },
];
const PROP = [
  { id: 'r1', ag: 'g2', t: 'Trzy wpisy na ten tydzień', o: 'Rondo 4v1 we wtorek, 1v1 w środę, animacja w piątek.', po: 'Dodaj do planu', ok: 'Dodane do planu tygodnia' },
  { id: 'r2', ag: 'g4', t: 'Zakończ „Animacje kolejki” albo zmień hasło', o: '148 wejść i 3 zakupy. „Kurs trenerski” ma 31 wejść i 11 zakupów.', po: 'Otwórz kampanie', idz: 'promocja' },
  { id: 'r3', ag: 'g1', t: 'Rondo 4+1v2: brakuje czasu serii', o: 'Autor nie podał, ile trwa seria i kiedy zmiana w środku.', po: 'Otwórz ćwiczenie', cw: 'r1' },
  { id: 'r4', ag: 'g3', t: 'Szkic odpowiedzi: Akademia Przykład', o: '8 drużyn i 14 trenerów. Propozycja: pokaz na żywo, potem oferta.', po: 'Otwórz szkic oferty', of: 'z1' },
];
const OF = [
  { id: 'o1', k: 'Example Academy', o: 'Sam', e: 'sam@example.com', w: 'klub', l: 'en', wal: 'EUR', c: 2800, okres: 'rok', vat: 'br', dr: 10, tr: 16, p: [1, 1, 1, 1], tx: { ...WZ.klub.w }, od: '2026-12-22', do: '2027-01-12', st: 'wys', kiedy: 'Dostarczona 22.12, 14:06' },
  { id: 'o2', k: 'UKS Wzorowy', o: 'Pani Ewo', e: 'ewa@przyklad.pl', w: 'szkol', l: 'pl', wal: 'PLN', c: 2500, okres: 'raz', vat: 'br', dr: 4, tr: 6, p: [1, 1, 1, 1], tx: { ...WZ.szkol.w }, od: '2026-12-20', do: '2027-01-10', st: 'tak', kiedy: 'Przyjęta 23.12' },
];
const OST = { szkic: ['Szkic', ''], wys: ['Wysłana', 'ok'], tak: ['Przyjęta', 'ok'], nie: ['Odrzucona', 'er'] };

/* ---------- statystyki (liczby przykładowe) ---------- */
const STR = { all: ['Wszystkie strony', 1], tmc: ['TMC Studio', .38], ron: ['Rondopedia', .27], thr: ['Throwinpedia', .19], def: ['Defensopedia', .06], skl: ['Sklep', .1] };
const dzienny = (baza, faza) => Array.from({ length: 180 }, (_, i) => baza * (.62 + i / 330) * [1, 1.12, 1.18, 1.1, .96, .8, .9][i % 7] * (1 + .13 * Math.sin(i * 2.3 + faza) + .07 * Math.sin(i * .9)));
const RUCH = dzienny(118, 1), KLIK = dzienny(41, 4);
const ZRODLA = [['Google', .39], ['Wprost', .23], ['Instagram', .19], ['Z naszych stron', .11], ['X', .05], ['Inne', .03]];
const STRONY = [['tmc', '/', 'Strona główna', .17], ['ron', '/rondo-4-na-2', 'Rondo 4 na 2', .13], ['thr', '/aut-w-pole-karne', 'Aut w pole karne', .09], ['tmc', '/pricing', 'Cennik', .08], ['ron', '/rondo-5-na-2', 'Rondo 5 na 2', .07], ['skl', '/pass', 'Pass', .05], ['def', '/obrona-1-na-1', 'Obrona 1 na 1', .03]];
const FRAZY = [['ron', 'rondo 4 na 2', .16, 4.2, 1.8], ['ron', 'rondo piłka nożna ćwiczenia', .11, 6.1, .9], ['thr', 'rzut z autu ćwiczenia', .09, 5.4, 2.3], ['tmc', 'tablica taktyczna online', .07, 11.6, 3.1], ['thr', 'throw in drills', .05, 9.8, -.7], ['tmc', 'program do rysowania taktyki', .04, 13.2, 1.4], ['ron', 'rondo drills', .03, 17.5, -2.2]];
const BADANIE = [['def', 'Defensopedia nie jest jeszcze w Search Console', 'Bez tego nie widać jej pozycji.', 'Dodaj'], ['tmc', '„tablica taktyczna online” jest na miejscu 12', 'Kilka miejsc wyżej to pierwsza strona Google.', 'Zobacz stronę'], ['ron', 'Google nie dodał jeszcze 3 stron', 'Nowe ćwiczenia z tego tygodnia.', 'Zobacz strony']];
const SOCS = [['ig', 4120, 268, 184], ['igr', 1310, 74, 61], ['x', 890, 21, 41], ['tt', 2240, 95, 22]];
