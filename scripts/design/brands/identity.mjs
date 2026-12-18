import { families, products } from './gest.mjs';
export const { accents, ink } = families[0];

const circle = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const stroke = (d,w,c) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

export function symbol(i) {
  const c = accents[i];
  const art = [
    circle(63,15,10.5,c) +
    stroke('M14 39Q50 36 85 28M48 38L25 84',16,c) +
    stroke('M56 57Q68 64 74 78',14,'#62d5cb') +
    stroke('M8 59L23 57',6,'#62d5cb'),
    [0,120,240].map((deg,j)=>{
      const color = j === 1 ? c : ink;
      return `<g transform="rotate(${deg} 50 50)">${circle(32,16,9,color)}${stroke('M14 43Q38 25 61 33',13,color)}</g>`;
    }).join('') + circle(50,50,5.5,c),
    circle(65,13,10,c) + circle(48,46,10,ink) +
    stroke('M39 17L20 31Q25 47 39 64L28 87',14,ink) +
    stroke('M85 28Q79 47 60 64L61 86',15,c)
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" role="img" aria-label="${products[i]}">${art[i]}</svg>`;
}

export function identity(i) {
  const c=accents[i], bg=i?'#fcfcf9':ink, fg=i?ink:'#f8faf8';
  const tone=[c,'#ac3212','#1748bf'][i];
  const logo=encodeURIComponent(symbol(i));
  const brand='header>div>a:first-child:has(img)';
  return `
    @font-face{font-family:TmcInter;src:url('/design-latin.woff2') format('woff2');font-weight:100 900;font-display:swap}
    @font-face{font-family:TmcInter;src:url('/design-latin-ext.woff2') format('woff2');font-weight:100 900;font-display:swap;unicode-range:U+0100-024F,U+1E00-1EFF}
    html:root,html.dark{
      --color-bg:${bg};--color-surface:${i?'#fff':'#182731'};--color-text:${fg};
      --color-muted:${i?'#435058':'#c3d0d5'};--color-accent:${c};
      --color-accent-text:${tone};--color-accent-ink:${i===2?'#fff':ink};
      --site-accent-soft:${c}16;--color-surface2:${i?'#eeefeb':'#233540'};
      --color-border:${i?'#17212426':'#ffffff29'};
    }
    body,body .font-sans,button,input,select,textarea{font-family:TmcInter,sans-serif}
    header:first-of-type{background:${bg};color:${fg}}
    ${brand}{display:inline-flex;align-items:center;gap:7px;flex-shrink:0;font-size:0;line-height:1}
    ${brand} span{display:none}
    ${brand} img{content:url("data:image/svg+xml,${logo}");width:46px;height:46px}
    ${brand}:after{content:"${products[i].toUpperCase()}";white-space:nowrap;color:${fg};font:italic 900 26px "Avenir Next Condensed",Impact,sans-serif;letter-spacing:-.012em}
    main#main>section:first-child,.kit-hero{
      background:linear-gradient(116deg,transparent 58%,${c}13 58% 64%,transparent 64% 65%,${c}0b 65% 67%,transparent 67%),
        radial-gradient(ellipse at 75% 50%,${c}18,transparent 64%),${bg}
    }
    main#main>section:first-child>.absolute{display:none}
    main .kit-drill-printable h1,main h1,.kit-hero h1,main#main>section:first-child h1,#results-title{
      font-family:Impact,"Arial Narrow",sans-serif;font-weight:400;
      letter-spacing:.01em;line-height:1.04;text-transform:uppercase;text-wrap:balance;max-width:none;
    }
    .kit-hero h1,main#main>section:first-child h1{
      font-size:clamp(2.65rem,${i===2?3.96:4.45}vw,4.7rem)
    }
    #results-title{font-size:clamp(1.55rem,2.2vw,2.25rem)}
    .kit-hero .text-accent-text,.studio-preview .text-accent{color:${tone}}
    .kit-button-brand,header a.bg-accent,main#main a.bg-accent,.studio-preview button.bg-accent{
      background:${c};color:${i===2?'#fff':ink};font-weight:730
    }
    .kit-button,header a.bg-accent,main#main a.bg-accent{border-radius:11px}
    .kit-hero form{background:white;border-radius:17px;border-color:#10202a30}
    .studio-preview,.kit-hero .shadow-xl,.kit-hero .shadow-lg{
      border-radius:20px;box-shadow:0 20px 46px -18px #091a294d,0 6px 0 -3px ${c}88;
    }
    .studio-preview button[aria-pressed=true]{color:${c};background:${c}20}
    .kit-hero fieldset button:not(.throwin-zone){border-radius:12px}
    #results article{border-radius:14px}
    .kit-drill-printable a.bg-tmc,.kit-hero a.bg-tmc{background:${accents[0]};color:${ink};font-weight:730}
    #results article h3{letter-spacing:-.025em}
    @media(max-width:1023px){
      ${brand}:after{font-size:22px}
      ${brand} img{height:36px;width:36px}
      ${brand}{gap:4px}
    }
    @media(max-width:640px){
      .kit-hero h1,main#main>section:first-child h1{font-size:clamp(1.75rem,${i===2?9.15:9.35}vw,3.3rem)}
      ${brand}:after{font-size:20px}
      .studio-preview{border-radius:15px}
    }
    @media(max-width:369px){
      ${brand} img{width:29px;height:29px}
      ${brand}:after{font-size:17px}
    }
  `;
}
