// El Gato de Cucho · tres en línea contra Cucho (Desafíos rápidos de la Guarida).
// Modos: clásico y «gato infinito» (cada jugador tiene máximo 3 fichas: al poner la cuarta, se va la más antigua).
// Dificultad: distraído (casi al azar), curioso (gana o bloquea lo evidente) y detective (minimax con margen humano).
// Partida al mejor de 3 rondas; ganar la partida da +1 carga de Intuición (api.onWin).
import { icon, esc } from '../core/ui.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const E = 'e', C = 'c'; // Emilia (brújula) y Cucho (huella)
const LEVELS = {
  distraido: { name: 'Cucho distraído', desc: 'Juega casi al azar: se distrae con todo.' },
  curioso: { name: 'Cucho curioso', desc: 'Gana si puede y bloquea las jugadas evidentes.' },
  detective: { name: 'Cucho detective', desc: 'Piensa varias jugadas adelante. ¡Muy difícil!' },
};
const MODES = {
  clasico: { name: 'Clásico', desc: 'Tres en línea de toda la vida.' },
  infinito: { name: 'Gato infinito', desc: 'Máximo 3 fichas cada uno: al poner la cuarta, la más antigua desaparece. ¡No hay empates!' },
};
const SAY = {
  start: ['¡Miau! Te advierto que soy un gato con experiencia en gatos.', 'Prepárate, Emi. Mis bigotes ya calcularon todo… creo.'],
  think: ['Mmm… déjame olfatear el tablero.', 'Estoy pensando con las orejas.', 'Un momento, se me cruzó una pelusa.'],
  block: ['¡Ajá! Esa línea no pasa por aquí.', '¡Te vi! Bloqueado con la patita.'],
  winC: ['¡Miau-ravilloso! Tres huellas en línea.', '¡Gané! ¿Me das una galleta de premio?'],
  winE: ['¡Increíble! No lo vi venir… y eso que tengo ojos de gato.', '¡Me ganaste! Voy a lavarme la cara para disimular.'],
  draw: ['Empate. Como dice el dicho: ¡gato encerrado!', 'Nadie gana… el tablero quedó lleno de pelos.'],
  vanish: ['¡Ojo! Tu ficha más antigua se va a ir.', 'Las fichas viejas se desvanecen, ¡como mis siestas!'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const fresh = () => ({ screen: 'setup', mode: 'clasico', level: 'curioso', round: 0, score: { e: 0, c: 0, d: 0 }, board: Array(9).fill(null), order: { e: [], c: [] }, turn: E, first: E, over: null, line: null, mood: 'jugueton', say: pick(SAY.start), busy: false, focus: 4, reward: null });
let S = fresh(), api = null, root = null, timer = 0;

// ---------- Reglas ----------
function winner(b) { for (const l of LINES) { const [a, x, y] = l; if (b[a] && b[a] === b[x] && b[a] === b[y]) return { who: b[a], line: l }; } return null; }
function place(st, who, i) {
  const b = st.board.slice(), order = { e: st.order.e.slice(), c: st.order.c.slice() };
  if (st.mode === 'infinito' && order[who].length >= 3) { const old = order[who].shift(); b[old] = null; }
  b[i] = who; order[who].push(i);
  return { ...st, board: b, order };
}
const free = (b) => b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
const other = (w) => (w === E ? C : E);
// Ficha que desaparecerá al poner la próxima (solo modo infinito)
const doomed = (st, who) => (st.mode === 'infinito' && st.order[who].length >= 3 ? st.order[who][0] : -1);

// ---------- Cucho ----------
function findWin(st, who) { for (const i of free(st.board)) { const n = place(st, who, i); if (winner(n.board)?.who === who) return i; } return -1; }
function minimax(st, who, depth, alpha, beta) {
  const w = winner(st.board);
  if (w) return w.who === C ? 100 - (8 - depth) : -100 + (8 - depth);
  const moves = free(st.board);
  if (!moves.length || depth === 0) return 0;
  let best = who === C ? -Infinity : Infinity;
  for (const i of moves) {
    const v = minimax(place(st, who, i), other(who), depth - 1, alpha, beta);
    if (who === C) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}
function cuchoMove(st) {
  const moves = free(st.board), rnd = () => moves[Math.floor(Math.random() * moves.length)];
  if (st.level === 'distraido') { const w = findWin(st, C); return w >= 0 && Math.random() < 0.4 ? w : rnd(); }
  const w = findWin(st, C); if (w >= 0) return w;
  const b = findWin(st, E); if (b >= 0) return { block: b };
  if (st.level === 'curioso') return st.board[4] ? rnd() : 4;
  if (Math.random() < 0.12) return rnd(); // margen humano
  const depth = st.mode === 'infinito' ? 6 : 9;
  let best = -Infinity, choice = moves[0];
  for (const i of moves) { const v = minimax(place(st, C, i), E, depth - 1, -Infinity, Infinity) + Math.random() * 0.5; if (v > best) { best = v; choice = i; } }
  return choice;
}

// ---------- Flujo ----------
const cellName = (i) => `fila ${Math.floor(i / 3) + 1}, columna ${(i % 3) + 1}`;
function startRound() {
  S = { ...S, screen: 'play', board: Array(9).fill(null), order: { e: [], c: [] }, over: null, line: null, turn: S.first, busy: false };
  S.mood = 'curioso'; S.say = S.round === 0 ? pick(SAY.start) : `Ronda ${S.round + 1}. ${S.first === C ? 'Esta vez empiezo yo.' : 'Empiezas tú, Emi.'}`;
  draw(); api.announce(`Ronda ${S.round + 1} de 3. ${S.turn === E ? 'Tu turno.' : 'Turno de Cucho.'}`);
  if (S.turn === C) cuchoTurn();
}
function endCheck() {
  const w = winner(S.board);
  const full = !free(S.board).length && S.mode === 'clasico';
  if (!w && !full) return false;
  S.over = w ? w.who : 'd'; S.line = w?.line || null; S.round += 1;
  if (w) S.score[w.who] += 1; else S.score.d += 1;
  S.mood = !w ? 'dormilon' : w.who === C ? 'jugueton' : 'curioso';
  S.say = pick(!w ? SAY.draw : w.who === C ? SAY.winC : SAY.winE);
  api.sfx[!w ? 'soft' : w.who === E ? 'solve' : 'meow']?.();
  const decided = S.score.e >= 2 || S.score.c >= 2 || S.round >= 3;
  if (decided) {
    S.screen = 'end';
    S.reward = S.score.e > S.score.c ? api.onWin({ mode: S.mode, level: S.level }) : null;
    if (S.score.e > S.score.c) api.sfx.win?.();
  }
  api.announce(`${!w ? 'Empate.' : w.who === E ? '¡Ganaste la ronda!' : 'Cucho ganó la ronda.'} Marcador: Emilia ${S.score.e}, Cucho ${S.score.c}.`);
  return true;
}
function play(i) {
  if (S.screen !== 'play' || S.over || S.busy || S.turn !== E || S.board[i]) return;
  S = place(S, E, i); S.focus = i; api.sfx.tap();
  api.announce(`Pusiste tu brújula en ${cellName(i)}.`);
  if (endCheck()) { draw(); return; }
  S.turn = C; cuchoTurn();
}
function cuchoTurn() {
  S.busy = true; S.mood = 'curioso'; S.say = pick(SAY.think); draw();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!root?.isConnected) return;
    const m = cuchoMove(S), i = typeof m === 'object' ? m.block : m;
    S = place(S, C, i); S.busy = false; S.turn = E;
    S.mood = typeof m === 'object' ? 'curioso' : 'jugueton';
    S.say = typeof m === 'object' ? pick(SAY.block) : doomed(S, E) >= 0 ? pick(SAY.vanish) : 'Tu turno, Emi.';
    api.sfx.step?.();
    api.announce(`Cucho puso su huella en ${cellName(i)}.`);
    endCheck(); draw();
    root.querySelector(`[data-cell="${S.focus}"]`)?.focus({ preventScroll: true });
  }, api.reduced() ? 250 : 700);
}

// ---------- Pintado ----------
function boardHTML() {
  const dE = S.over ? -1 : doomed(S, E), dC = S.over ? -1 : doomed(S, C);
  return `<div class="gato__board" role="grid" aria-label="Tablero del gato">${[0, 1, 2].map((r) => `<div role="row" class="gato__row">${[0, 1, 2].map((c) => {
    const i = r * 3 + c, v = S.board[i], win = S.line?.includes(i);
    const label = `${cellName(i)}: ${v === E ? 'brújula de Emilia' : v === C ? 'huella de Cucho' : 'vacía'}${i === dE || i === dC ? ', se irá en la próxima jugada' : ''}`;
    return `<button type="button" role="gridcell" class="gato__cell ${v ? 'is-' + v : ''} ${win ? 'is-win' : ''} ${i === dE || i === dC ? 'is-doomed' : ''}" data-cell="${i}" tabindex="${i === S.focus ? 0 : -1}" aria-label="${esc(label)}" ${v || S.over || S.busy ? 'aria-disabled="true"' : ''}>${v === E ? icon('compass') : v === C ? icon('paw-print') : ''}</button>`;
  }).join('')}</div>`).join('')}</div>`;
}
function cuchoHTML() {
  return `<div class="say say--cucho gato__say"><img class="say__face" src="${api.ui.face('cucho', S.mood)}" alt="" width="64" height="72"><div class="say__bubble"><span class="say__name">Cucho</span><p>${S.say}</p></div></div>`;
}
const opt = (group, key, o, on) => `<button type="button" class="gato__opt ${on ? 'is-on' : ''}" data-gato="${group}" data-arg="${key}" aria-pressed="${on}"><strong>${o.name}</strong><small>${o.desc}</small></button>`;
function draw() {
  if (!root) return;
  let body = '';
  if (S.screen === 'setup') {
    body = `${cuchoHTML()}
      <fieldset class="gato__group"><legend>Modo de juego</legend><div class="gato__opts">${Object.entries(MODES).map(([k, o]) => opt('mode', k, o, S.mode === k)).join('')}</div></fieldset>
      <fieldset class="gato__group"><legend>¿Qué Cucho te toca?</legend><div class="gato__opts">${Object.entries(LEVELS).map(([k, o]) => opt('level', k, o, S.level === k)).join('')}</div></fieldset>
      <div class="row"><button type="button" class="btn btn--gold btn--lg" data-gato="start"><span>¡A jugar!</span>${icon('arrow-right', 'ic--trail')}</button></div>
      <p class="small">Partida al mejor de 3 rondas. Si ganas la partida, Cucho te regala +1 carga de Intuición (máximo 3).</p>`;
  } else {
    const score = `<p class="gato__score"><span class="is-e">${icon('compass')} Emilia <b>${S.score.e}</b></span><span>Ronda ${Math.min(S.round + (S.screen === 'end' || S.over ? 0 : 1), 3)} de 3</span><span class="is-c"><b>${S.score.c}</b> Cucho ${icon('paw-print')}</span></p>`;
    let after = '';
    if (S.screen === 'end') {
      const won = S.score.e > S.score.c, tie = S.score.e === S.score.c;
      const r = S.reward;
      after = `<div class="gato__end ${won ? 'is-won' : ''}"><h3>${won ? '¡Ganaste la partida!' : tie ? 'Partida empatada' : 'Cucho ganó la partida'}</h3>
        <p>${won ? (r?.charge ? `+1 carga de Intuición · ${r.charge}/3` : `Ya tienes el máximo de cargas de Intuición (${r?.charges ?? 3}/3).`) : 'Practicar también es investigar: observa dónde bloqueó Cucho y vuelve a intentarlo.'}</p>
        <div class="row"><button type="button" class="btn btn--primary" data-gato="again">${icon('arrow-counter-clockwise')}<span>Otra partida</span></button><button type="button" class="btn" data-gato="setup">Cambiar modo</button></div></div>`;
    } else if (S.over) {
      after = `<div class="row"><button type="button" class="btn btn--primary" data-gato="next"><span>Siguiente ronda</span>${icon('arrow-right', 'ic--trail')}</button></div>`;
    }
    body = `${score}${cuchoHTML()}${boardHTML()}<p class="gato__hint small">${S.mode === 'infinito' ? 'Gato infinito: la ficha que parpadea es la que desaparecerá con la próxima jugada de ese jugador.' : 'Tú juegas con la brújula. Usa las flechas y Enter, o toca una casilla.'}</p>${after}`;
  }
  root.innerHTML = `<div class="gato gato--${S.screen}">${body}</div>`;
}

// ---------- Entrada ----------
function onClick(e) {
  const cell = e.target.closest('[data-cell]');
  if (cell) { play(Number(cell.dataset.cell)); return; }
  const b = e.target.closest('[data-gato]'); if (!b) return;
  const a = b.dataset.gato;
  if (a === 'mode') { S.mode = b.dataset.arg; api.sfx.tap(); draw(); root.querySelector(`[data-gato="mode"][data-arg="${S.mode}"]`)?.focus(); }
  else if (a === 'level') { S.level = b.dataset.arg; api.sfx.tap(); draw(); root.querySelector(`[data-gato="level"][data-arg="${S.level}"]`)?.focus(); }
  else if (a === 'start' || a === 'again') { S.round = 0; S.score = { e: 0, c: 0, d: 0 }; S.first = E; S.reward = null; api.sfx.go?.(); startRound(); focusCell(); }
  else if (a === 'next') { S.first = other(S.first); startRound(); focusCell(); }
  else if (a === 'setup') { S.screen = 'setup'; S.mood = 'jugueton'; S.say = '¿Revancha con otras reglas? ¡Acepto!'; draw(); }
}
function focusCell() { root.querySelector(`[data-cell="${S.focus}"]`)?.focus({ preventScroll: true }); }
function onKey(e) {
  const cell = e.target.closest?.('[data-cell]'); if (!cell) return;
  const i = Number(cell.dataset.cell), r = Math.floor(i / 3), c = i % 3;
  const map = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (map[e.key]) {
    e.preventDefault();
    const nr = (r + map[e.key][0] + 3) % 3, nc = (c + map[e.key][1] + 3) % 3;
    S.focus = nr * 3 + nc;
    root.querySelectorAll('[data-cell]').forEach((el) => el.setAttribute('tabindex', Number(el.dataset.cell) === S.focus ? 0 : -1));
    focusCell();
  } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(i); focusCell(); }
}

export default {
  // api: { sfx, ui, announce, reduced, onWin() → { charge, charges } }
  mount(el, a) {
    api = a;
    if (root !== el) { root = el; el.addEventListener('click', onClick); el.addEventListener('keydown', onKey); }
    if (S.busy && S.turn === C && S.screen === 'play') { S.busy = false; cuchoTurn(); return; }
    draw();
  },
  reset() { clearTimeout(timer); S = fresh(); },
};
