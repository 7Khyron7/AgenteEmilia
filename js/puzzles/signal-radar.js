// «El rastreo de la Torre» · buscaminas amable sobre un mapa antiguo de Puerto Bruma.
// - Cada partida elige uno de los mapas al azar y genera interferencias, balizas y ruta nuevas.
// - Tocar una casilla despejada muestra cuántas interferencias hay alrededor (las 8 vecinas).
// - La primera casilla siempre es segura. Tocar una interferencia NO hace perder: 2 s de estática y se sigue.
// - Objetivo: encontrar las 3 balizas de señal. La señal de la brújula indica si estás cerca (más caliente).
// - Modo historia: una «señal desconocida» (Julián) avanza siempre un paso adelante y llega primero a la torre.
// api: { sfx, ui, announce, reduced, mode: 'story'|'quick', onWin(result) → { xp?, charge?, charges? } }
import { icon } from '../core/ui.js';

const MAPS = [
  { src: './assets/radar/mapa1.webp', area: [3.3, 5.2, 93.7, 89.8], tower: [0.5, 0.44] },
  { src: './assets/radar/mapa2.webp', area: [2.5, 3.3, 95.2, 93.7], tower: [0.48, 0.41] },
];
export const SIZES = {
  story: { cols: 11, rows: 6, traps: 12, label: 'Duelo' },
  facil: { cols: 8, rows: 5, traps: 6, label: 'Fácil · 8×5' },
  medio: { cols: 11, rows: 6, traps: 12, label: 'Medio · 11×6' },
  dificil: { cols: 15, rows: 8, traps: 22, label: 'Difícil · 15×8 (mapa grande)' },
};
const BEACONS = 3;
const SAY = {
  start: 'La aguja tiembla: hay interferencia. Toca una casilla para empezar: la primera siempre es segura.',
  zero: 'Zona despejada: no hay interferencias cerca, así que el radar abrió las vecinas.',
  static: '¡Bzzzt! Interferencia. Me tapo las orejas dos segundos… ¡y seguimos! No perdiste nada.',
  beacon: (n) => (n < BEACONS ? `¡Baliza ${n} de ${BEACONS}! La señal se hace más clara.` : '¡Tercera baliza! Triangulando la torre…'),
  mark: 'Marcaste una zona sospechosa. Si te equivocas, toca de nuevo para quitar la marca.',
  alert: '¡Alguien más está rastreando nuestra misma frecuencia!',
  heat: ['Señal débil: la baliza está lejos.', 'Señal media: vas acercándote.', 'Señal fuerte: ¡está muy cerca!', '¡Señal muy fuerte! Está justo al lado.'],
};

let S = null, api = null, root = null, lockT = 0, endT = 0, alertT = 0, press = 0, pressed = false;
const rnd = (n) => Math.floor(Math.random() * n);
const idx = (x, y) => y * S.cols + x;
const nbrs = (i) => { const x = i % S.cols, y = Math.floor(i / S.cols), out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < S.cols && ny < S.rows) out.push(idx(nx, ny)); } return out; };
const cheb = (a, b) => Math.max(Math.abs((a % S.cols) - (b % S.cols)), Math.abs(Math.floor(a / S.cols) - Math.floor(b / S.cols)));

function fresh(size) {
  const cfg = SIZES[size], map = rnd(MAPS.length);
  const [tx, ty] = MAPS[map].tower;
  return { size, mode: api.mode, cols: cfg.cols, rows: cfg.rows, nTraps: cfg.traps, map, tower: Math.min(cfg.rows - 1, Math.floor(ty * cfg.rows)) * cfg.cols + Math.min(cfg.cols - 1, Math.floor(tx * cfg.cols)),
    traps: null, beacons: [], open: new Set(), marks: new Set(), hit: new Set(), found: [], busy: false, markMode: false, focus: 0, msg: SAY.start, mood: 'curioso', heat: -1, rival: [], phase: !api.tutDone?.() ? 'tutorial' : 'play', result: null, hits: 0, alertShown: false };
}

// Genera el tablero después del primer toque (la casilla y sus vecinas quedan seguras)
function generate(first) {
  const safe = new Set([first, ...nbrs(first), S.tower]);
  const traps = new Set();
  // Modo historia: la ruta de Julián (de una esquina a la torre) cruza 2 interferencias a propósito
  if (api.mode === 'story') {
    const corners = [0, S.cols - 1, (S.rows - 1) * S.cols, S.rows * S.cols - 1];
    const start = corners.sort((a, b) => cheb(b, first) - cheb(a, first))[0];
    const path = line(start, S.tower);
    S.rival = path;
    const cand = path.filter((c, k) => k > 0 && k < path.length - 1 && !safe.has(c));
    [0.35, 0.7].forEach((f) => { const c = cand[Math.min(cand.length - 1, Math.floor(f * cand.length))]; if (c !== undefined) traps.add(c); });
    S.rivalTraps = [...traps];
  }
  while (traps.size < S.nTraps) { const c = rnd(S.cols * S.rows); if (!safe.has(c) && !(S.rival || []).slice(0, 1).includes(c)) traps.add(c); }
  S.traps = traps;
  // Balizas: casillas seguras que el primer despeje no abre, separadas entre sí
  const pre = flood(first, true);
  const pool = [];
  for (let c = 0; c < S.cols * S.rows; c++) if (!traps.has(c) && !pre.has(c) && c !== S.tower && cheb(c, first) >= 2) pool.push(c);
  pool.sort(() => Math.random() - 0.5);
  for (const c of pool) { if (S.beacons.length >= BEACONS) break; if (S.beacons.every((b) => cheb(b, c) >= 3)) S.beacons.push(c); }
  for (const c of pool) { if (S.beacons.length >= BEACONS) break; if (!S.beacons.includes(c)) S.beacons.push(c); }
}
function line(a, b) {
  let x0 = a % S.cols, y0 = Math.floor(a / S.cols); const x1 = b % S.cols, y1 = Math.floor(b / S.cols);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy; const out = [];
  for (;;) { out.push(idx(x0, y0)); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  return out;
}
const count = (c) => nbrs(c).filter((n) => S.traps.has(n)).length;
function flood(start, dry = false) {
  const seen = new Set(), q = [start];
  // Las balizas no se abren solas: hay que tocarlas (la barra de señal guía hacia ellas)
  while (q.length) { const c = q.pop(); if (seen.has(c) || S.traps.has(c) || (!dry && S.marks.has(c)) || (!dry && c !== start && S.beacons.includes(c))) continue; seen.add(c); if (count(c) === 0) nbrs(c).forEach((n) => { if (!seen.has(n)) q.push(n); }); }
  return seen;
}

// ---------- Jugadas ----------
function reveal(c) {
  if (S.phase !== 'play' || S.busy || S.open.has(c) || S.hit.has(c)) return;
  if (S.markMode) { toggleMark(c); return; }
  if (S.marks.has(c)) { S.msg = 'Esa casilla está marcada como sospechosa. Quita la marca si quieres revisarla.'; draw(); return; }
  if (!S.traps) { generate(c); armRivalAlert(); }
  if (S.traps.has(c)) {
    S.hit.add(c); S.hits += 1; S.busy = true; S.mood = 'dormilon'; S.msg = SAY.static; api.sfx.bump?.();
    api.announce('Interferencia. Espera dos segundos.');
    draw();
    clearTimeout(lockT); lockT = setTimeout(() => { S.busy = false; S.mood = 'curioso'; S.msg = 'Listo, la estática pasó. Esa casilla queda marcada como interferencia.'; draw(); focusCell(); }, api.reduced() ? 600 : 2000);
    return;
  }
  const opened = flood(c); opened.forEach((n) => S.open.add(n));
  const newB = S.beacons.filter((b) => opened.has(b) && !S.found.includes(b));
  if (newB.length) {
    S.found.push(...newB); api.sfx.find?.(); S.mood = 'jugueton'; S.msg = SAY.beacon(S.found.length);
    api.announce(S.msg);
    if (S.found.length >= BEACONS) { finish(); return; }
  } else {
    const left = S.beacons.filter((b) => !S.found.includes(b)), d = Math.min(...left.map((b) => cheb(b, c)));
    S.heat = d <= 1 ? 3 : d <= 2 ? 2 : d <= 4 ? 1 : 0;
    S.mood = 'curioso';
    S.msg = opened.size > 1 ? `${SAY.zero} ${SAY.heat[S.heat]}` : `Número ${count(c)}: hay ${count(c)} ${count(c) === 1 ? 'interferencia' : 'interferencias'} alrededor. ${SAY.heat[S.heat]}`;
    api.sfx.tap?.(); api.announce(`${cellName(c)}: ${count(c)}. ${SAY.heat[S.heat]}`);
  }
  draw(); focusCell();
}
function toggleMark(c) {
  if (S.open.has(c) || S.hit.has(c) || S.phase !== 'play') return;
  if (S.marks.has(c)) S.marks.delete(c); else S.marks.add(c);
  S.msg = S.marks.has(c) ? SAY.mark : 'Marca quitada.'; api.sfx.tap?.(); api.announce(`${cellName(c)} ${S.marks.has(c) ? 'marcada' : 'sin marca'}.`);
  draw(); focusCell();
}
const cellName = (c) => `Fila ${Math.floor(c / S.cols) + 1}, columna ${(c % S.cols) + 1}`;

// Segundos después de que el punto naranja aparece, el radar se detiene y Emilia lo nota.
// Pasa una sola vez por partida y el botón «Continuar» devuelve el control.
function armRivalAlert() {
  if (api.mode !== 'story' || S.alertShown) return;
  S.alertShown = true;
  clearTimeout(alertT);
  alertT = setTimeout(() => {
    if (S.phase !== 'play' || S.alertShown === 'done') return;
    S.alertShown = 'done';
    S.phase = 'alert'; S.busy = true;
    api.sfx.bump?.();
    api.announce(`Emilia: ${SAY.alert}`);
    draw();
    root.querySelector('[data-rad="alertok"]')?.focus?.({ preventScroll: true });
  }, api.reduced() ? 1200 : 3000);
}
function resumeRivalAlert() {
  if (S.phase !== 'alert') return;
  S.phase = 'play'; S.busy = false;
  api.sfx.go?.();
  draw(); focusCell();
}

function finish() {
  if (api.mode === 'story') {
    S.phase = 'race'; S.busy = true; draw();
    api.sfx.go?.();
    clearTimeout(endT); endT = setTimeout(() => { S.phase = 'end'; S.busy = false; S.result = api.onWin({ hits: S.hits }); api.sfx.win?.(); draw(); root.querySelector('.rad__end')?.scrollIntoView({ block: 'nearest', behavior: api.reduced() ? 'auto' : 'smooth' }); }, api.reduced() ? 300 : 1700);
  } else {
    S.phase = 'end'; S.result = api.onWin({ hits: S.hits, size: S.size }); api.sfx.win?.(); draw();
  }
}

// ---------- Pintado ----------
// Avance de la señal desconocida: siempre un poco por delante de Emilia
function rivalProgress() {
  if (S.phase === 'race' || S.phase === 'end') return 1;
  const total = S.cols * S.rows - S.nTraps, mine = S.found.length / BEACONS * 0.75 + (S.open.size / total) * 0.25;
  return Math.min(0.93, mine + 0.18);
}
function boardHTML() {
  const M = MAPS[S.map], [ax, ay, aw, ah] = M.area, end = S.phase === 'end' || S.phase === 'race';
  const cells = [];
  for (let c = 0; c < S.cols * S.rows; c++) {
    const open = S.open.has(c), hit = S.hit.has(c), mark = S.marks.has(c), beacon = S.found.includes(c), tower = end && c === S.tower;
    const rivalTrap = end && api.mode === 'story' && (S.rivalTraps || []).includes(c);
    const n = open && !beacon ? count(c) : 0;
    const cls = ['rad__cell', open ? 'is-open' : 'is-hidden', hit ? 'is-hit' : '', mark ? 'is-mark' : '', beacon ? 'is-beacon' : '', tower ? 'is-tower' : '', rivalTrap ? 'is-rivaltrap' : '', n ? 'n' + n : ''].join(' ');
    const inner = beacon ? icon('compass') : hit ? icon('wifi-slash') : mark ? icon('wifi-slash') : n ? n : '';
    const label = `${cellName(c)}: ${beacon ? 'baliza encontrada' : hit ? 'interferencia' : mark ? 'marcada como sospechosa' : open ? (n ? `${n} interferencias alrededor` : 'despejada') : 'sin revisar'}`;
    cells.push(`<button type="button" role="gridcell" class="${cls}" data-cell="${c}" tabindex="${c === S.focus ? 0 : -1}" aria-label="${label}">${inner}</button>`);
  }
  // Señal desconocida (modo historia)
  let rival = '';
  if (api.mode === 'story' && S.rival.length) {
    const k = Math.round(rivalProgress() * (S.rival.length - 1)), c = S.rival[k];
    const pos = (q) => [((q % S.cols) + 0.5) / S.cols * 100, (Math.floor(q / S.cols) + 0.5) / S.rows * 100];
    const [rx, ry] = pos(c);
    const route = end ? `<svg class="rad__route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${S.rival.map((q) => pos(q).join(',')).join(' ')}"/></svg>` : '';
    rival = `${route}<span class="rad__rival" style="left:${rx}%;top:${ry}%" aria-hidden="true"></span>`;
  }
  return `<div class="rad__scroll"><div class="rad__map" style="--cols:${S.cols}"><img src="${M.src}" alt="Mapa antiguo de Puerto Bruma, con la Torre del Reloj al centro" draggable="false">
    <div class="rad__grid" role="grid" aria-label="Radar de ${S.cols} columnas por ${S.rows} filas. Flechas para moverte, Enter para revisar, M para marcar." style="left:${ax}%;top:${ay}%;width:${aw}%;height:${ah}%;grid-template-columns:repeat(${S.cols},1fr);grid-template-rows:repeat(${S.rows},1fr)">${cells.join('')}${rival}</div></div></div>`;
}
function hud() {
  const beacons = Array.from({ length: BEACONS }, (_, i) => `<span class="rad__b ${i < S.found.length ? 'is-on' : ''}">${icon('compass')}</span>`).join('');
  const heat = S.heat >= 0 ? `<span class="rad__heat h${S.heat}" title="Señal de la brújula"><i></i><i></i><i></i><i></i></span>` : '';
  const rival = api.mode === 'story' ? `<div class="rad__duel"><span>${icon('compass')} Emilia <b>${Math.round(S.found.length / BEACONS * 100)}%</b></span><span class="rad__unknown">Señal desconocida <b>${Math.round(rivalProgress() * 100)}%</b></span></div>` : '';
  return `<div class="rad__hud"><div class="rad__beacons" aria-label="Balizas: ${S.found.length} de ${BEACONS}">${beacons}</div>${heat}
    <button type="button" class="btn btn--small ${S.markMode ? 'btn--gold' : ''}" data-rad="mark" aria-pressed="${S.markMode}">${icon('wifi-slash')}<span>${S.markMode ? 'Marcando: toca para salir' : 'Marcar interferencia'}</span></button></div>${rival}`;
}
function sayHTML(who, mood, text) {
  return `<div class="say say--${who} rad__say"><img class="say__face" src="${api.ui.face(who, mood)}" alt="" width="64" height="72"><div class="say__bubble"><span class="say__name">${api.ui.CAST[who]?.name || 'Cucho'}</span><p>${text}</p></div></div>`;
}
function tutorialHTML() {
  const demo = ['0', '2', 'x', '0', '2', 'x', '0', '1', '1'];
  return `<section class="rad__tut"><div class="rad__demo" aria-hidden="true">${demo.map((d) => `<span class="${d === 'x' ? 'is-x' : d === '0' ? 'is-0' : 'n' + d}">${d === 'x' ? icon('wifi-slash') : d === '0' ? '' : d}</span>`).join('')}</div>
    <div>${sayHTML('cucho', 'jugueton', 'Así se lee el radar: cada número dice cuántas zonas de interferencia hay en las 8 casillas que lo rodean. Los dos «2» del medio tocan las dos interferencias de la derecha; los «1» de abajo solo tocan una. Las casillas vacías de la izquierda no tienen ninguna cerca, ¡y se abren solas!')}
    <ul class="rad__rules"><li>${icon('check')} La primera casilla siempre es segura.</li><li>${icon('wifi-slash')} Si tocas una interferencia no pierdes: solo hay 2 segundos de estática.</li><li>${icon('compass')} Encuentra las 3 balizas. La barra de señal te dice si estás cerca.</li><li>${icon('lock-simple')} ¿Sospechas de una casilla? Márcala con «Marcar interferencia» o manteniéndola presionada.</li></ul>
    <button type="button" class="btn btn--gold btn--lg" data-rad="tutok"><span>¡Entendido, a rastrear!</span>${icon('arrow-right', 'ic--trail')}</button></div></section>`;
}
function endHTML() {
  const r = S.result || {};
  if (api.mode !== 'story') {
    return `<section class="rad__end"><h3>${icon('seal-check')} ¡Triangulación completa!</h3><p>${S.hits ? `Tocaste ${S.hits} ${S.hits === 1 ? 'interferencia' : 'interferencias'}, y aun así lo lograste.` : '¡Sin tocar ninguna interferencia!'} ${r.charge ? `+1 carga de Intuición (${r.charge}/3).` : `Cargas de Intuición al máximo (${r.charges ?? 3}/3).`}</p>
      <div class="row"><button type="button" class="btn btn--primary" data-rad="again">${icon('arrow-counter-clockwise')}<span>Otro mapa</span></button></div></section>`;
  }
  return `<section class="rad__end"><p class="rad__perfect">${icon('seal-check')} Triangulación perfecta${r.xp ? ` · +${r.xp} XP` : ''}</p>
    <p>La señal desconocida llegó un segundo antes… pero mira su ruta en el mapa: <strong>cruzó dos zonas de interferencia sin revisarlas</strong>.</p>
    <div class="rad__comic">${sayHTML('julian', 'confiado', '¡Demasiado lenta, detective! Julián Vargas, coleccionista. Nos vemos en la torre.')}${sayHTML('emi', 'determinada', 'Llegó primero… pero cruzó a ciegas. Eso deja rastros. Por ahora es solo una sospecha: en la torre buscaremos pruebas.')}</div>
    <div class="row"><button type="button" class="btn btn--gold btn--lg" data-action="go" data-arg="inicio"><span>Volver a la Guarida</span>${icon('arrow-right', 'ic--trail')}</button></div></section>`;
}
function alertHTML() {
  return `<section class="rad__alert" role="group" aria-label="Pausa del radar">${sayHTML('emi', 'curiosa', SAY.alert)}
    <div class="row"><button type="button" class="btn btn--gold btn--lg" data-rad="alertok"><span>Continuar</span>${icon('arrow-right', 'ic--trail')}</button></div></section>`;
}
function draw() {
  if (!root) return;
  let body;
  if (S.phase === 'tutorial') body = tutorialHTML();
  else {
    const raceMsg = S.phase === 'race' ? '¡La señal desconocida llegó primero a la torre!' : S.msg;
    body = `${hud()}${boardHTML()}<div aria-live="polite">${S.phase === 'race' ? sayHTML('emi', 'curiosa', raceMsg) : S.phase === 'alert' ? sayHTML('emi', 'curiosa', 'La señal sigue viva. Sigamos con método.') : sayHTML('cucho', S.mood, raceMsg)}</div>${S.phase === 'alert' ? alertHTML() : ''}${S.phase === 'end' ? endHTML() : ''}`;
  }
  root.innerHTML = `<div class="rad rad--${S.phase}">${body}</div>`;
}
function focusCell() { root?.querySelector(`[data-cell="${S.focus}"]`)?.focus({ preventScroll: true }); }

// ---------- Entrada ----------
function onClick(e) {
  if (pressed) { pressed = false; return; }
  if (S.phase === 'alert') { if (e.target.closest('[data-rad="alertok"]')) resumeRivalAlert(); return; }
  const cell = e.target.closest('[data-cell]');
  if (cell) { S.focus = Number(cell.dataset.cell); reveal(S.focus); return; }
  const b = e.target.closest('[data-rad]'); if (!b) return;
  const a = b.dataset.rad;
  if (a === 'mark') { S.markMode = !S.markMode; api.sfx.tap?.(); draw(); }
  else if (a === 'tutok') { api.tutSeen?.(); S.phase = 'play'; api.sfx.go?.(); draw(); focusCell(); }
  else if (a === 'again') { start(S.size); }
}
function onKey(e) {
  const cell = e.target.closest?.('[data-cell]'); if (!cell) return;
  const c = Number(cell.dataset.cell), x = c % S.cols, y = Math.floor(c / S.cols);
  const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (mv) {
    e.preventDefault();
    const nx = Math.max(0, Math.min(S.cols - 1, x + mv[0])), ny = Math.max(0, Math.min(S.rows - 1, y + mv[1]));
    S.focus = idx(nx, ny);
    root.querySelectorAll('[data-cell]').forEach((el) => el.setAttribute('tabindex', Number(el.dataset.cell) === S.focus ? 0 : -1));
    focusCell();
  } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(c); }
  else if (e.key === 'm' || e.key === 'M' || e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleMark(c); }
}
// Mantener presionado (celular) o clic derecho: marcar
function onDown(e) {
  const cell = e.target.closest('[data-cell]'); if (!cell || e.pointerType === 'mouse') return;
  clearTimeout(press); pressed = false;
  press = setTimeout(() => { pressed = true; S.focus = Number(cell.dataset.cell); toggleMark(S.focus); navigator.vibrate?.(30); }, 450);
}
const onUp = () => clearTimeout(press);
function onContext(e) { const cell = e.target.closest('[data-cell]'); if (!cell) return; e.preventDefault(); S.focus = Number(cell.dataset.cell); toggleMark(S.focus); }

function start(size) { clearTimeout(lockT); clearTimeout(endT); clearTimeout(alertT); S = fresh(size); draw(); }

export default {
  // el: contenedor; a: api; opts: { size, fresh }
  mount(el, a, opts = {}) {
    api = a;
    if (location.search.includes('debug')) window.__a005radar = () => S; // solo para pruebas automáticas
    if (root !== el) {
      root = el;
      el.addEventListener('click', onClick); el.addEventListener('keydown', onKey); el.addEventListener('contextmenu', onContext);
      el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('pointerleave', onUp);
    }
    if (!S || opts.fresh || S.mode !== a.mode || (opts.size && opts.size !== S.size)) { start(opts.size || (a.mode === 'story' ? 'story' : 'medio')); return; }
    draw();
  },
};
