import { families, fonts, mark, word } from './marks.mjs';

export function skin(f,i) {
  const {accents,ink,paper}=families[f];
  const studio=i===0, ac=accents[i];
  const bg=studio?[paper,ink,'#171625'][f]:paper;
  const text=studio&&f?'#fff':ink;
  const action=f===1&&i?'white':ink;
  const radius=['22px','4px','14px'][f];
  const logo=encodeURIComponent(mark(f,i));
  const accentText=studio&&f?ac:[['#106449','#913216','#234994'],['#10213c','#bc2920','#234994'],['#cefa66','#992537','#5836ad']][f][i];
  const heading=['Georgia,serif','Impact,"Arial Narrow",sans-serif','"Inter Variable","Arial Black",sans-serif'][f];
  const tint=['#ffeedb','#e0eae4','#e7efff'][i];
  return `
  html:root,html.dark {
    --color-bg:${bg};--color-surface:${studio&&f?'#24263b':paper};--color-text:${text};
    --color-muted:${studio&&f?'#c6cddd':'#47545c'};--color-surface2:${studio&&f?'#353854':'#ecece6'};
    --color-accent:${ac};--color-accent-text:${accentText};--color-accent-ink:${action};
    --color-border:${studio&&f?'#414459':'#dedfd8'};
    --site-accent-soft:${tint};
  }
  header:first-of-type {background:${bg}!important;color:${text};}
  header>div>a:first-child:has(img) {display:inline-flex!important; align-items:center;gap:7px;flex-shrink:0;
    font-size:0!important;line-height:1!important;letter-spacing:0}
  header>div>a:first-child:has(img) span{display:none}
  header>div>a:first-child:has(img) img{content:url("data:image/svg+xml,${logo}");width:46px;height:46px}
  header>div>a:first-child:has(img):after{content:"${word(f,i)}";white-space:nowrap;color:${text};font:${fonts[f]};letter-spacing:${['-.06em','.012em','-.075em'][f]}}
  main h1 {font-family:${heading}!important;font-weight:${[700,400,900][f]}!important;
    text-transform:${f===1?'uppercase':'none'};letter-spacing:${['-.055em','.005em','-.065em'][f]}!important;
    line-height:1.04!important}
  main h1 span,.kit-hero .text-accent-text{color:${accentText}!important}
  .kit-hero,main#main>section:first-child{background:${[
    'radial-gradient(ellipse at 78% 40%,'+tint+',transparent 65%),'+paper,
    'linear-gradient(112deg,transparent 58%, '+ac+'2a 58% 61%,transparent 61% 62%,'+ac+'2a 62% 65%,transparent 65%),'+bg,
    'radial-gradient(ellipse at 84% 38%,'+ac+'45,transparent 58%),'+bg
  ][f]}!important}
  .kit-button,.kit-hero form,header a.bg-accent,main#main a.bg-accent,.studio-preview,.kit-hero .overflow-hidden,#results article {
    border-radius:${radius}!important}
  .kit-button-brand,header a.bg-accent,main#main a.bg-accent,.studio-preview button.bg-accent{background:${ac}!important;color:${action}!important}
  .studio-preview button[aria-pressed=true]{color:${accentText}!important;background:${ac}26!important}
  ${f===0?`
    main#main>section:first-child>.relative>div>span:first-child,.studio-preview .text-accent{color:#145339!important}
    .studio-preview{background:#fffcf4;box-shadow:6px 6px 0 #152f29;border:2px solid #152f29}
    .kit-hero .shadow-xl,.kit-hero .shadow-lg{box-shadow:5px 5px 0 #152f29;border:2px solid #152f29}
    main h1{font-style:italic}
    .kit-hero form{border:1.5px solid #152f29}
    .kit-hero form button,header .kit-button{border-radius:16px!important}
  `:''}
  ${f===1?`
    header{border-top:5px solid ${ac}}
    .kit-hero h1{font-size:clamp(2rem,4.7vw,4.7rem);max-width:19ch}
    .kit-hero form,.studio-preview{border:2px solid ${ac}}
    .kit-hero fieldset button:not(.throwin-zone){border-radius:4px}
    .kit-hero .text-accent-text.uppercase{letter-spacing:.22em}
    .kit-button-brand,main#main a.bg-accent{font-weight:800;text-transform:uppercase;letter-spacing:.02em}
  `:''}
  ${f===2?`
    .kit-hero form, .kit-button-brand, main#main a.bg-accent{border-radius:32px!important}
    .kit-hero .text-accent-text.uppercase{letter-spacing:.23em}
    .kit-hero form{box-shadow:0 6px 22px #211d3414}
  `:''}
  @media(max-width:1023px){
    header>div>a:first-child:has(img) img{width:37px;height:37px}
    header>div>a:first-child:has(img):after{font-size:${studio?17:20}px}
    header>div>a:first-child:has(img){gap:4px}
  }
  @media(max-width:480px){
    main#main>section:first-child h1{font-size:2.1rem!important}
    .kit-hero h1{font-size:1.86rem!important}
    header>div>a:first-child:has(img) img{width:34px;height:34px}
  }
  @media(max-width:368px){
    header>div>a:first-child:has(img):after{font-size:${studio?14:17}px}
    header>div>a:first-child:has(img) img{width:28px;height:28px}
    header>div>a:first-child:has(img){flex-shrink:1}
  }`;
}
