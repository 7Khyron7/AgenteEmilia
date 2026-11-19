// Salón del Relojero (Caso 02) · ilustración vectorial PROVISIONAL de 1200x675.
// Al recibir la ilustración de Flow, cambiar `art` en mission-02.js por la ruta de la imagen
// y ajustar x/y de cada objeto (en %).
const plank = (y) => `<path d="M0 ${y}h1200" stroke="#5a3519" stroke-width="2" opacity=".45"/>`;
const books = (x, y, n, seed) => Array.from({ length: n }, (_, i) => { const c = ['#7a2f2c', '#2f6d63', '#c99a45', '#3d5a80', '#8a5a33'][(i + seed) % 5], h = 46 + ((i * 7 + seed) % 18); return `<rect x="${x + i * 15}" y="${y - h}" width="13" height="${h}" rx="2" fill="${c}"/>`; }).join('');

export const salonSvg = `<svg viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="salT salD">
<title id="salT">Salón del Relojero</title>
<desc id="salD">Salón antiguo con un reloj de pie, una chimenea con candelabro, un gabinete con cerradura, una mesa con una taza, un sillón con un periódico, una estantería y una puerta entreabierta. Hay objetos en el suelo.</desc>
<defs><linearGradient id="sw" x2="0" y2="1"><stop stop-color="#3b2416"/><stop offset="1" stop-color="#5a3a22"/></linearGradient><linearGradient id="sf" x2="0" y2="1"><stop stop-color="#8a5a33"/><stop offset="1" stop-color="#5e3b20"/></linearGradient><radialGradient id="sl" cx=".5" cy=".4" r=".6"><stop stop-color="#ffd98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="500" fill="url(#sw)"/>
${Array.from({ length: 13 }, (_, i) => `<rect x="${i * 95 + 8}" y="300" width="80" height="180" rx="4" fill="none" stroke="#2a180d" stroke-width="3" opacity=".5"/>`).join('')}
<rect width="1200" height="500" fill="url(#sl)"/>
<rect y="490" width="1200" height="185" fill="url(#sf)"/>${plank(530)}${plank(580)}${plank(635)}
<!-- Reloj de pie (detenido) -->
<g transform="translate(95 110)"><rect width="90" height="360" rx="8" fill="#6b3f1f"/><rect x="10" y="12" width="70" height="70" rx="35" fill="#e9dcb8" stroke="#c99a45" stroke-width="5"/><path d="M45 47V22M45 47l14 10" stroke="#2a180d" stroke-width="4" stroke-linecap="round"/><rect x="25" y="110" width="40" height="190" rx="6" fill="#3b2416"/><circle cx="45" cy="250" r="14" fill="#c99a45"/><path d="M45 120v116" stroke="#c99a45" stroke-width="3"/></g>
<!-- Llave oxidada de adorno -->
<g transform="translate(430 160) rotate(-20)"><circle r="16" fill="none" stroke="#8a5a3c" stroke-width="7"/><rect x="12" y="-4" width="56" height="8" fill="#8a5a3c"/><rect x="52" y="4" width="8" height="14" fill="#8a5a3c"/><rect x="62" y="4" width="6" height="10" fill="#8a5a3c"/></g><path d="M425 120v24" stroke="#2a180d" stroke-width="2"/>
<!-- Gabinete con cerradura forzada -->
<g transform="translate(220 330)"><rect width="160" height="150" rx="6" fill="#7a4a26"/><rect x="10" y="10" width="68" height="130" fill="#6b3f1f"/><rect x="82" y="10" width="68" height="130" fill="#6b3f1f"/><rect x="66" y="96" width="28" height="36" rx="4" fill="#c99a45"/><circle cx="80" cy="110" r="5" fill="#2a180d"/><path d="M62 92l-14-10M98 132l12 9M60 128l-12 6M100 96l14-8" stroke="#f3e2b0" stroke-width="2.5"/></g>
<!-- Chimenea con candelabro -->
<g transform="translate(470 250)"><rect width="260" height="22" rx="4" fill="#8a5a33"/><rect x="20" y="22" width="220" height="200" fill="#4a2e1a"/><rect x="65" y="80" width="130" height="142" rx="60" fill="#1d120b"/><path d="M95 222c10-40 30-55 35-80 6 25 30 40 36 80z" fill="#e8853a" opacity=".8"/></g>
<g transform="translate(600 175)"><rect x="-4" y="20" width="8" height="55" fill="#c99a45"/><path d="M-40 30q40 25 80 0" stroke="#c99a45" stroke-width="6" fill="none"/><rect x="-44" y="10" width="8" height="22" fill="#f3e2b0"/><rect x="-4" y="0" width="8" height="22" fill="#f3e2b0"/><rect x="36" y="10" width="8" height="22" fill="#f3e2b0"/><ellipse cx="0" cy="77" rx="22" ry="5" fill="#c99a45"/></g>
<!-- Estantería con libro de recetas -->
<g><rect x="920" y="140" width="190" height="200" rx="4" fill="#6b3f1f"/>${books(932, 228, 11, 1)}${books(932, 322, 6, 3)}<rect x="1032" y="270" width="64" height="52" rx="3" fill="#c9533b"/><path d="M1052 284v26M1062 284v26M1072 284v26M1047 284h30" stroke="#fff4d6" stroke-width="3"/></g>
<!-- Puerta entreabierta -->
<g><rect x="1120" y="130" width="80" height="360" fill="#1d120b"/><path d="M1120 130l60 18v330l-60 12z" fill="#7a4a26"/><circle cx="1168" cy="320" r="6" fill="#c99a45"/></g>
<!-- Mesa auxiliar con taza tibia -->
<g transform="translate(720 470)"><rect width="110" height="12" rx="3" fill="#8a5a33"/><rect x="10" y="12" width="8" height="70" fill="#5e3b20"/><rect x="92" y="12" width="8" height="70" fill="#5e3b20"/></g>
<g transform="translate(770 440)"><path d="M-18 0h36l-4 30h-28z" fill="#f3ecd9" stroke="#2a180d" stroke-width="2"/><path d="M18 8q14 0 10 12-3 7-12 6" fill="none" stroke="#2a180d" stroke-width="3"/><path d="M-6 -6q-8-14 2-24M6 -6q-8-14 2-24" fill="none" stroke="#f3ecd9" stroke-width="3" opacity=".8"/></g>
<!-- Sillón con periódico de 1985 -->
<g transform="translate(860 400)"><rect x="0" y="40" width="160" height="110" rx="20" fill="#2f6d63"/><rect x="10" y="0" width="140" height="70" rx="22" fill="#357a6f"/><rect x="40" y="58" width="90" height="24" fill="#2a5a52"/></g>
<g transform="translate(930 468) rotate(-8)"><rect x="-38" y="-14" width="76" height="30" fill="#ece5cf" stroke="#8a8270" stroke-width="1.5"/><path d="M-30 -6h40M-30 0h56M-30 6h48" stroke="#8a8270" stroke-width="2"/></g>
<!-- Suelo: huella con barro, nota rasgada con brújula y guante moderno -->
<g transform="translate(540 612) rotate(-12)" fill="#3e2b16"><ellipse cx="0" cy="0" rx="17" ry="30"/><ellipse cx="2" cy="44" rx="13" ry="14"/><path d="M-30 30q10 6 20 0M18 -20q10 4 14 -6" stroke="#3e2b16" stroke-width="4" fill="none"/></g>
<g transform="translate(390 600) rotate(10)"><path d="M-40 -22h64l10 8-6 10 8 8-6 18h-70z" fill="#f6ead0" stroke="#8a7a5c" stroke-width="2"/><circle cx="-12" cy="0" r="13" fill="none" stroke="#3b2a17" stroke-width="2"/><path d="M-12 -12v24M-24 0h24M-12 -9l3 9-3 9-3-9z" stroke="#c9533b" stroke-width="1.5" fill="#c9533b"/></g>
<g transform="translate(1085 602) rotate(-20)"><path d="M-30 10h50q10 0 10-10v-6q0-6-6-6h-6v-14q0-5-5-5t-5 5v12h-4v-18q0-5-5-5t-5 5v18h-4v-16q0-5-5-5t-5 5v16h-4v-10q0-5-5-5t-5 5v24z" fill="#3d5a80" stroke="#1f3350" stroke-width="2"/><rect x="-34" y="4" width="14" height="10" rx="3" fill="#e2b04f"/></g>
</svg>`;
