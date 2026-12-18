export const products = ['TMC Studio', 'Rondopedia', 'Throwinpedia'];
export const families = [
  {name:'Ekipa', line:'Uśmiech z boiska', note:'Trener w czapce, partner do podań i zawodnik przy linii. Trzy postacie z jednej drużyny.', ink:'#152f29', paper:'#fff9eb', accents:['#85e2a2','#ff834e','#89baff']},
  {name:'Herb', line:'Jeden klub, trzy sekcje', note:'Tarcza na koszulce, inicjały i pasy klubowe. Każda sekcja ma własne barwy i układ liter.', ink:'#10213c', paper:'#f7f5ef', accents:['#f9d443','#e64034','#2b53c6']},
  {name:'Gest', line:'Grę tworzą ludzie', note:'Ruch ręki trenera, krąg zawodników i wyrzut piłki. Sylwetki powstają z szerokich, płynnych linii.', ink:'#19172a', paper:'#f6f5fb', accents:['#cefa66','#ff8573','#b2a1ff']},
];
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`;

function team(i,c,ink) {
  const cream='#fff9eb';
  const face=`<g transform="rotate(${[-9,9,-4][i]} 50 54)">
    ${circle(50,54,32,cream)}
    ${path('M21 43Q29 36 37 37L43 25M21 65L28 63L34 73L32 80M74 34L68 41L77 50L82 48',c)}
    <g stroke="none">${circle(40,52,3.8,ink)}${i===1?'':circle(60,52,3.8,ink)}</g>
    ${i===1?path('M55 52Q60 46 65 51'):''}
    ${path('M37 62Q50 76 64 61')}
    ${path('M58 62L64 61L65 65')}
  </g>`;
  const icons=[
    path('M17 41C12 8 53 -2 69 25L91 27Q94 31 84 34L21 45Z',c)+path('M19 41Q38 27 69 25M43 32Q39 16 53 13')+circle(36,9,3,ink),
    path('M11 45C16 9 65 4 82 25M78 14L84 26L71 28')+path('M90 64C84 93 41 100 19 80M21 91L16 78L30 77')+circle(13,50,6,c)+circle(89,58,6,c),
    path('M26 70C10 58 6 30 28 18M75 70C91 58 94 30 72 18')+circle(50,17,14,c)+path('M43 17L50 12L57 17L54 24H46Z',ink)+path('M22 30Q17 18 32 12L36 24L28 32ZM78 30Q83 18 68 12L64 24L72 32Z',cream)
  ];
  return `<g stroke="${ink}" stroke-width="4.7" stroke-linecap="round" stroke-linejoin="round">${face}${icons[i]}</g>`;
}

function club(i,c,ink) {
  const light='#fff9e9', base=i===0?ink:c, fg=i===0?c:light;
  const monogram=[
    'M22 27H78V39H72L69 34H55V63L60 66V70H40V66L45 63V34H31L28 39H22Z',
    'M30 27H60L70 36V46L61 53L72 68H59L48 54H42V68H30ZM42 35V46H54L59 42V38L55 35Z',
    'M21 27H79V40H73L70 35H55V68H45V35H30L27 40H21ZM24 44H38V51H24ZM62 44H76V51H62Z'
  ];
  return path('M7 12L50 3L93 12V46Q93 78 50 98Q7 78 7 46Z',base)+
    `<path d="M13 17L50 9L87 17V46Q87 75 50 91Q13 75 13 46Z" stroke="${fg}" stroke-width="3" fill="none"/>
    <path d="${monogram[i]}" fill-rule="evenodd" fill="${fg}"/>`+
    path('M32 74H68L60 79H40Z',fg)+circle(50,18,3.6,fg)
}
function gesture(i,c,ink) {
  const dark=i===0?c:ink, second=i===0?'#62d9a8':c;
  if(i===0) return circle(62,16,11,c)+path('M4 35Q44 41 91 19Q104 28 88 37L64 48Q47 55 42 86Q23 100 24 77Q26 59 39 48Q5 55 4 35Z',dark)+path('M61 55Q75 57 88 80Q91 95 73 90L51 67Z',second);
  if(i===1) return [0,120,240].map((angle,j)=>`<g transform="rotate(${angle} 50 50)">${circle(35,13,9,j===1?second:dark)}${path('M11 33Q50 7 74 34Q77 43 67 44Q46 30 23 45Q7 49 11 33Z',j===1?second:dark)}</g>`).join('');
  return circle(50,13,10,second)+circle(50,49,10,dark)+path('M35 10Q-4 36 31 66L30 90Q49 99 49 75Q49 64 37 56Q17 40 35 10Z',dark)+path('M65 10Q104 36 69 66L70 90Q51 99 51 75Q51 64 63 56Q83 40 65 10Z',second);
}
export function mark(family,app) {
  const {accents,ink}=families[family];
  const art=[team,club,gesture][family](app,accents[app],ink);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" role="img" aria-label="${products[app]}">${art}</svg>`;
}
export function word(family,app) {
  const name=products[app];
  return family===1?name.toUpperCase():family===2?name.toLowerCase():name;
}
export const fonts = [
  'bold 24px Georgia, serif',
  'italic 25px Impact, "Arial Narrow", sans-serif',
  '900 24px "Inter Variable", "Arial Black", sans-serif'
];
