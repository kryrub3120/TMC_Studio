// Animacja startowa z makiety: ustawienie i ruchy (metry). Wymaga eksportu `board` z scripts/landing/scenes.mjs
// (w makiecie użyto kopii z `export function board`).
import {board} from '../../../../scripts/landing/scenes.mjs';
export const T={pl:['Atak prawą stroną','Szukaj trzeciego','Bieg za plecy']};
const start={h5:[46,44],h6:[55,32],h2:[60,60],h8:[64,20],h10:[66,46],h11:[78,8],h9:[79,32],h7:[77,61],
 o1:[102,34],o2:[88,13],o5:[88,27],o4:[88,41],o3:[88,55],o6:[70,27],o8:[72,40]};
export function starter(portrait){const [a,b,c]=T.pl;
 const d=board({name:a,title:a,portrait,goalkeepers:['o1'],start,ball:[48.8,45.6],steps:[
 {title:b,ball:[72.6,34.4],move:{h9:[75,33],h10:[70,49],h7:[80,62],o4:[83,36.5],o8:[69,42]}},
 {title:c,ball:[95.6,57.4],via:{h7:[[88,63]]},move:{h7:[92,60],h9:[91,35],h11:[93,16],o3:[90,53],o4:[93.5,40],o1:[102.6,30.5]}},
 ]});
 return d;}
