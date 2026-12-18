import {families,fonts,word,mark,spacing} from './gest.mjs';
import {skin as original} from './skin.mjs';

export function skin(f,i){
  const {ink,paper,accents}=families[f], c=accents[i];
  const bg=i?paper:ink, fg=i?ink:paper;
  const tone=i?[['','#b32f0d','#1748bf'],['','#a0340b','#184daa'],['','#ac3025','#006669']][f][i]:c;
  const buttons=i&&f!==1?'#fff':ink;
  const heading=['"Avenir Next Condensed", Impact','Impact, "Arial Narrow"','"DIN Condensed", Impact'][f];
  const logo=encodeURIComponent(mark(f,i));
  const size=['clamp(3.1rem,4.2vw,4.5rem)','clamp(3rem,4.45vw,4.65rem)','clamp(3.5rem,4.85vw,5rem)'][f];
  const radius=['8px','26px','13px'][f];
  const bgArt=[
    'linear-gradient(116deg,transparent 58%, '+c+'24 58% 64%,transparent 64% 65%,'+c+'16 65% 67%,transparent 67%),',
    'radial-gradient(ellipse at 75% 55%,'+c+'36, transparent 62%),',
    'linear-gradient(128deg,transparent 35%,'+c+'17),'
  ][f];
  return original(2,i)+`
    html:root,html.dark{
      --color-bg:${bg};--color-surface:${i?paper:ink};--color-text:${fg};
      --color-muted:${i?'#435058':'#c3d0d5'};--color-accent:${c};
      --color-accent-text:${tone};--color-accent-ink:${buttons};
      --site-accent-soft:${c}16;--color-surface2:${i?'#eeeee9':'#ffffff10'};
      --color-border:${i?'#17212426':'#ffffff29'};
    }
    header:first-of-type{background:${bg}!important;color:${fg}}
    header>div>a:first-child:has(img) img{content:url("data:image/svg+xml,${logo}");width:46px;height:46px}
    header>div>a:first-child:has(img):after{content:"${word(f,i)}";color:${fg};font:${fonts[f]};letter-spacing:${spacing[f]}}
    main#main>section:first-child,.kit-hero{background:${bgArt}${bg}!important}
    main#main>section:first-child>.absolute{display:none}
    main h1,.kit-hero h1,main#main>section:first-child h1{
      font-family:${heading},sans-serif!important;font-size:${size}!important;
      font-weight:${[900,400,700][f]}!important;font-style:${f===0?'italic':'normal'}!important;
      letter-spacing:${['-.008em','.008em','-.006em'][f]}!important;line-height:${[1.04,1.02,1.01][f]}!important;
      text-transform:uppercase;text-wrap:balance;max-width:none;
    }
    main h1 span,.kit-hero .text-accent-text,.studio-preview .text-accent{color:${tone}!important}
    .kit-button-brand,header a.bg-accent,main#main a.bg-accent,.studio-preview button.bg-accent{background:${i===1&&!f?'#c23913':c}!important;color:${buttons}!important}
    .kit-hero form,.kit-button,header a.bg-accent,main#main a.bg-accent,.studio-preview,.kit-hero .overflow-hidden,#results article{border-radius:${radius}!important}
    .studio-preview button[aria-pressed=true]{color:${tone}!important;background:${c}20!important}
    .kit-hero form{background:white}
    ${f===0?'.kit-hero fieldset button:not(.throwin-zone){border-radius:6px}.kit-hero form{border-left:4px solid '+c+'}':''}
    ${f===1?'.kit-hero .shadow-xl,.kit-hero .shadow-lg,.studio-preview{box-shadow:0 12px 0 -6px '+c+'82,0 20px 34px -15px #101e2544}':''}
    ${f===2?'.kit-hero form{border:1px solid '+ink+'55}.kit-hero h1{max-width:100%}.kit-hero .uppercase{letter-spacing:.3em}':''}
    html[lang^="pl"] .throwin-hero h1{font-size:clamp(2.6rem,${[3.65,3.97,4][f]}vw,4.1rem)!important}
    @media(max-width:1023px){
      header>div>a:first-child:has(img):after{font-size:${[22,18,24][f]}px}
      header>div>a:first-child:has(img) img{height:36px;width:36px}
    }
    @media(max-width:640px){
      html[lang^="pl"] .throwin-hero h1,main h1,.kit-hero h1,main#main>section:first-child h1{font-size:clamp(1.75rem,${i===2?[8.55,9.2,9.2][f]:[9.45,9.3,10][f]}vw,3.3rem)!important}
      header>div>a:first-child:has(img):after{font-size:${[20,16,22][f]}px}
    }
    @media(max-width:369px){
      header>div>a:first-child:has(img) img{width:29px;height:29px}
      header>div>a:first-child:has(img):after{font-size:${[17,14,19][f]}px}
    }
  `;
}
