// Escena explorable · Biblioteca del reloj (Misión 01)
// Ilustración vectorial 1200x675 (16:9). Los hotspots de mission-01.js usan
// porcentajes sobre este mismo lienzo: si se reemplaza por una ilustración
// raster de 1200x675, basta con conservar la posición de los objetos.

function rng(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
const BOOKS=['#c9533b','#e2b04f','#2f7d6f','#5d86a8','#d98f4e','#3f5f4f','#b9473a','#e7d3a1','#7a9a6b'];

function shelf(x,w,seed){
  const r=rng(seed);let out=`<rect x="${x}" y="46" width="${w}" height="428" rx="6" fill="#5c3a1f"/><rect x="${x+12}" y="58" width="${w-24}" height="404" fill="#2e1d10"/>`;
  for(let row=0;row<5;row++){
    const base=58+(row+1)*80.8;let bx=x+16;
    while(bx<x+w-30){
      const bw=12+Math.round(r()*14),bh=46+Math.round(r()*24),c=BOOKS[Math.floor(r()*BOOKS.length)];
      if(r()<.12){out+=`<rect x="${bx}" y="${base-bh+6}" width="${bh-6}" height="${bw}" fill="${c}" transform="rotate(-${8+Math.round(r()*10)} ${bx} ${base})"/>`;bx+=bh*.75;continue}
      out+=`<rect x="${bx}" y="${base-bh}" width="${bw}" height="${bh}" rx="2" fill="${c}"/><rect x="${bx+3}" y="${base-bh+10}" width="${bw-6}" height="3" fill="#00000030"/>`;
      bx+=bw+2;
    }
    out+=`<rect x="${x+10}" y="${base}" width="${w-20}" height="9" fill="#7a4d29"/>`;
  }
  return out;
}

function paw(x,y,rot){return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="#4a2f1a" opacity=".42"><ellipse cx="0" cy="5" rx="7" ry="6"/><circle cx="-7" cy="-4" r="2.6"/><circle cx="-2.5" cy="-8" r="2.6"/><circle cx="2.5" cy="-8" r="2.6"/><circle cx="7" cy="-4" r="2.6"/></g>`}

export const librarySvg = `<svg viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="libT libD" preserveAspectRatio="xMidYMid meet">
<title id="libT">Biblioteca del reloj, 17:30</title>
<desc id="libD">Sala con dos grandes estanterías, un reloj de pared, una vitrina vacía en el centro, un escritorio con un registro abierto y una mesa de lectura con una cámara y una fotografía.</desc>
<defs>
 <linearGradient id="libWall" x2="0" y2="1"><stop stop-color="#123532"/><stop offset="1" stop-color="#21504a"/></linearGradient>
 <linearGradient id="libFloor" x2="0" y2="1"><stop stop-color="#9b6a3b"/><stop offset="1" stop-color="#6d4424"/></linearGradient>
 <radialGradient id="libLamp" cx=".5" cy="0" r="1"><stop stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
 <radialGradient id="libGlow" cx=".5" cy=".5" r=".5"><stop stop-color="#fff3cf" stop-opacity=".35"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
 <linearGradient id="libGlass" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#d9f1f4" stop-opacity=".55"/><stop offset="1" stop-color="#9fcbd2" stop-opacity=".25"/></linearGradient>
</defs>
<rect width="1200" height="475" fill="url(#libWall)"/>
<path d="M0 410h1200" stroke="#0d2826" stroke-width="3" opacity=".6"/>
<path d="M330 120v290M870 120v290" stroke="#0d2826" stroke-width="2" opacity=".35"/>
<rect width="1200" height="24" fill="#0c2725"/>
<ellipse cx="600" cy="240" rx="250" ry="200" fill="url(#libGlow)"/>
${shelf(28,272,7)}
${shelf(900,272,19)}
<!-- Reloj: 17:30 -->
<g transform="translate(430 128)">
 <circle r="70" fill="#c99a45"/><circle r="61" fill="#f4ead2"/><circle r="61" fill="none" stroke="#7a5420" stroke-width="2"/>
 ${Array.from({length:12},(_,i)=>`<rect x="-2" y="-56" width="4" height="${i%3?8:13}" fill="#3b2a17" transform="rotate(${i*30})"/>`).join('')}
 <rect x="-3.5" y="-34" width="7" height="38" rx="3" fill="#1d1a14" transform="rotate(165)"/>
 <rect x="-2.5" y="-50" width="5" height="54" rx="2.5" fill="#1d1a14" transform="rotate(180)"/>
 <circle r="6" fill="#c99a45"/>
 <path d="M-8 70h16l-3 46h-10z" fill="#a37934"/><circle cy="124" r="13" fill="#d9ab52"/>
</g>
<!-- Filtración en el techo -->
<ellipse cx="612" cy="26" rx="58" ry="14" fill="#0a1f1d"/><ellipse cx="600" cy="30" rx="30" ry="8" fill="#163a36"/>
<g fill="#a9dbe6"><path d="M612 54c6 9 8 14 0 18-8-4-6-9 0-18z"/><path d="M604 104c5 8 7 12 0 16-7-4-5-8 0-16z" opacity=".85"/><path d="M616 152c4 7 6 10 0 13-6-3-4-6 0-13z" opacity=".7"/></g>
<!-- Suelo y alfombra -->
<rect y="472" width="1200" height="203" fill="url(#libFloor)"/>
<path d="M0 506h1200M0 548h1200M0 600h1200M0 652h1200" stroke="#5a3519" stroke-width="2" opacity=".55"/>
<path d="M140 472v34M420 506v42M700 472v34M980 506v42M250 548v52M560 548v52M860 548v52M1110 548v52M80 600v52M400 600v52M760 600v52M1040 600v52" stroke="#5a3519" stroke-width="2" opacity=".35"/>
<ellipse cx="600" cy="520" rx="250" ry="34" fill="#7b2e2c" opacity=".5"/>
<!-- Vitrina -->
<rect x="525" y="316" width="150" height="16" rx="3" fill="#a06a3c"/>
<rect x="535" y="332" width="130" height="146" fill="#8a5a33"/><rect x="547" y="344" width="106" height="122" fill="none" stroke="#6b421f" stroke-width="3"/>
<rect x="540" y="196" width="120" height="12" rx="3" fill="#d9ab52"/>
<rect x="546" y="208" width="108" height="108" fill="url(#libGlass)" stroke="#e6f6f8" stroke-width="3"/>
<path d="M560 300l40-80M582 306l30-60" stroke="#ffffff" stroke-width="3" opacity=".45"/>
<rect x="575" y="292" width="50" height="24" rx="3" fill="#6d2525"/><rect x="580" y="288" width="40" height="6" rx="2" fill="#8d3434"/>
<ellipse cx="612" cy="198" rx="22" ry="4" fill="#bfe6ee" opacity=".9"/>
<rect x="580" y="350" width="40" height="16" rx="3" fill="#d9ab52"/><text x="600" y="362.5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#3b2a17">C-12</text>
<g transform="rotate(-6 600 408)"><rect x="571" y="378" width="58" height="62" fill="#fbf7ec"/><rect x="577" y="384" width="46" height="40" fill="#1f5a52"/><rect x="590" y="396" width="20" height="16" rx="2" fill="#14524b" stroke="#d9ab52" stroke-width="1.5"/><rect x="586" y="372" width="28" height="10" fill="#e9dca8" opacity=".85"/></g>
<!-- Escritorio con registro -->
<g transform="translate(150 455)"><path d="M0 0l-22 52" stroke="#2e2a24" stroke-width="5"/><path d="M-30 -8h44l-10 -26h-24z" fill="#2f6d63"/><path d="M-26 -8h38l90 110h-200z" fill="url(#libLamp)"/></g>
<path d="M88 500h370l22 32H66z" fill="#a6703f"/><rect x="66" y="532" width="414" height="112" fill="#7d4e2c"/>
<path d="M90 560h366M272 560v84" stroke="#5e3a1f" stroke-width="3"/><rect x="170" y="584" width="44" height="7" rx="3" fill="#d9ab52"/><rect x="330" y="584" width="44" height="7" rx="3" fill="#d9ab52"/>
<path d="M208 478l62 8v24l-70-6z" fill="#f6efdc" stroke="#3b2a17" stroke-width="1.5"/><path d="M270 486l66-10 8 26-74 8z" fill="#fbf6e8" stroke="#3b2a17" stroke-width="1.5"/>
<path d="M214 488l48 6M213 495l48 6M282 490l48-7M284 497l48-7" stroke="#8a7a5c" stroke-width="1.5"/><path d="M300 470l40 22" stroke="#1d1a14" stroke-width="4" stroke-linecap="round"/>
<!-- Mesa de lectura con cámara y foto -->
<path d="M712 520h300l16 26H696z" fill="#a6703f"/><rect x="706" y="546" width="14" height="96" fill="#6d4424"/><rect x="1000" y="546" width="14" height="96" fill="#6d4424"/>
<rect x="752" y="488" width="64" height="38" rx="6" fill="#2a2724"/><circle cx="784" cy="507" r="13" fill="#6f8b97" stroke="#1a1816" stroke-width="4"/><rect x="760" y="482" width="18" height="8" rx="2" fill="#2a2724"/>
<g transform="rotate(5 880 505)"><rect x="846" y="478" width="70" height="54" fill="#fbf7ec"/><rect x="852" y="484" width="58" height="36" fill="#cfd8cc"/><rect x="862" y="498" width="34" height="12" fill="#5c6b66"/><circle cx="868" cy="514" r="4" fill="#2e3a37"/><circle cx="890" cy="514" r="4" fill="#2e3a37"/><rect x="870" y="492" width="16" height="7" fill="#1f5a52"/></g>
<!-- Nota bajo el estante -->
<g transform="rotate(-8 1090 476)"><rect x="1068" y="466" width="46" height="22" fill="#f7efd6"/><path d="M1074 474h26M1074 480h18" stroke="#9a8a66" stroke-width="2"/></g>
<rect x="900" y="466" width="272" height="10" fill="#4a2e17"/>
${paw(905,640,-35)}${paw(950,610,-25)}${paw(990,580,-20)}${paw(1030,548,-15)}${paw(1062,518,-10)}
</svg>`;
