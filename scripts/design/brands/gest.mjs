export { products } from './marks.mjs';
import { products } from './marks.mjs';

export const families = [
  {name:'Zryw', ink:'#101d26', paper:'#f6f7f1', accents:['#acfa68','#ff572c','#235bea'],
    note:'Pochylone litery i mocne cięcia. Ruch ciała podpowiada kierunek zagrania.'},
  {name:'Razem', ink:'#102e29', paper:'#fff9ed', accents:['#78ebba','#ff8045','#5287f6'],
    note:'Otwarte ramiona, łuk uśmiechu i krąg partnerów. Ciepłe tło i zwarte tytuły.'},
  {name:'Podpis', ink:'#171d32', paper:'#f8f6f2', accents:['#f5cb81','#c84033','#007e82'],
    note:'Płynna kreska łączy gest z inicjałem. Wąskie wersaliki i spokojne barwy.'},
];
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const fill=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const line=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const spin=fn=>[0,120,240].map((deg,j)=>`<g transform="rotate(${deg} 50 50)">${fn(j)}</g>`).join('');

function sprint(i,a,b){
  if(i===0) return dot(64,15,11,a)
    +fill('M5 32L90 22Q95 37 70 40L57 42L36 82L12 91L36 44L0 48Z',a)
    +fill('M53 62L62 46Q75 51 84 78L68 86Q65 71 53 62Z',b)
    +fill('M3 55L27 51L23 59H1Z',b);
  if(i===1) return spin(j=>dot(30,17,9,j===1?a:b)
    +fill('M8 41Q38 15 74 31L62 45Q39 35 6 55Z',j===1?a:b))+dot(50,50,5,a);
  return dot(68,13,10,a)+dot(49,45,10,b)
    +fill('M10 28L44 8Q55 13 43 23L28 34L48 65L34 94L14 94L28 67Z',b)
    +fill('M52 65Q71 48 82 22L96 23Q87 51 69 70L70 93H51Z',a);
}
function together(i,a,b){
  const expression = i ? b : '#102e29';
  const face=(x,y,r)=>dot(x,y,r,a)+dot(x-5,y-2,1.9,expression)+dot(x+5,y-2,1.9,expression)+line('M'+(x-5)+' '+(y+4)+'q5 5 10 0',expression,2.6);
  if(i===0) return line('M14 30Q50 68 86 30',b,17)+line('M50 54V84',b,19)
    +face(50,21,16)+dot(14,12,5,a)+dot(86,12,5,a);
  if(i===1) return spin(j=>{
    const col=j===0?a:b;
    return dot(50,12,10,col)+line('M26 26Q50 45 74 26',col,13);
  })+dot(50,50,6,a);
  return line('M34 22Q5 44 38 68V86M66 22Q95 44 62 68V86',b,13)
    +face(50,48,14)+dot(50,13,11,a);
}
function signature(i,a,b){
  if(i===0) return line('M9 34Q45 20 90 27Q81 47 56 41C30 35 12 86 35 87C53 88 47 48 67 44',a,10)
    +dot(53,10,8,a)+line('M61 58Q69 69 81 72',b,10);
  if(i===1) return line('M20 86L38 32M12 47C12 22 51 6 74 17C105 32 67 66 44 56Q64 73 81 85',b,10)
    +dot(46,39,9,a)+dot(19,15,7,a);
  return line('M8 32Q28 19 43 33C54 44 31 85 47 86Q60 87 64 58Q67 39 91 32',b,10)
    +line('M43 33Q60 20 74 31',a,9)+dot(59,10,8,a)+dot(55,46,6,b);
}
export function mark(f,i){
  const {accents,ink,paper}=families[f];
  const art=[sprint,together,signature][f](i,accents[i],i?ink:f===0?'#62d5cb':paper);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" role="img" aria-label="${products[i]}">${art}</svg>`;
}
export const fonts=[
  'italic 900 26px "Avenir Next Condensed", Impact, sans-serif',
  '900 23px "Avenir Next", "Arial Black", sans-serif',
  'bold 29px "DIN Condensed", Impact, sans-serif'
];
export const spacing=['-.01em','-.045em','.02em'];
export function word(f,i){return f===1?products[i]:products[i].toUpperCase()}
