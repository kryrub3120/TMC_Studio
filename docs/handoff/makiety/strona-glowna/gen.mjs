import{writeFileSync}from'node:fs';import{strona}from'./wspolne.mjs';
for(const k of'abcde'){const m=await import(`./${k}.mjs`);writeFileSync(`strona/${k}.html`,strona(m.tytul,m.styl,m.html,m.js))}
