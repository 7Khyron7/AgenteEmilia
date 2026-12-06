// «Ordena la orden de conservación» · Fase 1 de «El plano del archivo» (Caso 01).
// CARPETA VIVA (0.8.14): el orden que la jugadora deja en la carpeta se ejecuta AL INSTANTE —
// cada tira colocada (o quitada) dispara una simulación completa (route-exec.js) y Cucho la
// recorre en el plano del lado. Ya no hay botón «Comprobar»: el plano es el juez, siempre.
// cfg: { tiras:[{id,from,dir,count,to,text}] (el ROUTE maestro de la misión, nunca mutado),
//        answer:[ids] (referencia del encadenado canónico), execBoard:'maze' (cfg del tablero),
//        executing, reorderNote, guide, intro:{title, paras[], quote}, truco:{summary,text} }
// st:  { intro:boolean, order:[ids colocados], pool:[ids barajados],
//        exec: null | { frames, footprints, result, cursor, phase: 'playing'|'done', skipTo, complete } }
//        exec.skipTo = huellas que el plano repinta instantáneas al montar (prefijo ya visto);
//        exec.complete = la orden estaba completa al simular (gating único de éxito).
import { icon, esc, say, btn, feedback } from '../core/ui.js';
import { simulateRoute } from './route-exec.js';
import { failMsgOf } from './grid-path.js';

const ARROW = { norte: '↑', sur: '↓', este: '→', oeste: '←' };
const ROSE = 'N ↑ · S ↓ · E → · O ←';

const byId = (cfg) => Object.fromEntries(cfg.tiras.map((t) => [t.id, t]));
const fmt = (tpl, map = {}) => String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (map[k] != null ? map[k] : ''));
function shuffled(cfg) {
  const s = cfg.tiras.map((t) => t.id);
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  // Nunca inicia ya ordenado (Review Focus 6); con 6 ids únicos el reverso nunca es el answer.
  return s.join() === cfg.answer.join() ? s.reverse() : s;
}

const focusIn = (id, sel) => {
  const el = document.querySelector(`#main [data-puzzle="${id}"] ${sel}`);
  if (el) { el.focus({ preventScroll: false }); return true; }
  return false;
};
// Sin paseo en curso el foco vuelve a la carpeta: a la tira suelta siguiente (o a la colocada, o a Reiniciar).
const refocus = (cfg, st, id) => {
  if (st.exec?.phase === 'playing') return; // el foco del paseo vive en «Saltar» (grid-path.js)
  if (focusIn(id, '.tl__pool .tcard:first-of-type')) return;
  if (focusIn(id, '.tl__slot.is-filled button')) return;
  focusIn(id, '[data-action="routeorder.clear"]');
};

// Tablero del plano (cfg.execBoard) para el motor: mismo recorte que usaba «Comprobar».
function boardOf(ctx, cfg) {
  const bc = ctx.mission.puzzles[cfg.execBoard];
  return { cols: bc.cols, rows: bc.rows, start: bc.start, shelves: bc.shelves, specials: bc.specials, goal: bc.goal };
}
// El plano vuelve a la entrada, sin rastro: al vaciar la carpeta (clear / remove a cero).
function resetBoard(ctx, cfg) {
  const bc = ctx.mission.puzzles[cfg.execBoard];
  const mst = ctx.m.p?.[cfg.execBoard];
  if (bc && mst) { mst.pos = bc.start; mst.trail = [bc.start]; mst.step = 0; mst.fx = ''; mst.alert = ''; }
}
// Una simulación por cambio: el paseo se guarda tal como quedó y el plano lo revela en mountExec.
// Al añadir (keepPrefix) solo se anima lo nuevo (Math.min del prefijo ya visto); al quitar NUNCA
// se anima: la ruta nueva COMPLETA se repinta instantánea (skipTo = footprints.length).
function startExec(ctx, cfg, st, keepPrefix) {
  const old = st.exec?.footprints?.length ?? 0;
  const sim = simulateRoute(cfg.tiras, boardOf(ctx, cfg), st.order);
  st.exec = { ...sim, cursor: 0, phase: 'playing',
    skipTo: keepPrefix ? Math.min(old, sim.footprints.length) : sim.footprints.length,
    complete: st.order.length === cfg.tiras.length };
  st.reopened = false;             // una nueva ejecución vuelve a poder sellar la carpeta
}

export default {
  init: (cfg) => ({ intro: false, order: [], pool: shuffled(cfg), exec: null }),

  // Saves de la web 0.8.13 (sin skipTo ni complete) y ya resueltas:
  //  (a) tiras colocadas y nunca ejecutadas (orden sin exec) → paseo reconstruido que concluye
  //      INSTANTÁNEO al montar (la acción fue de 0.8.13: no hay nada que animar).
  //  (b) paseo guardado antes del primer tick (cursor 0, sin skipTo) → concluye instantáneo al
  //      montar (grid-path lo lleva a skip()); con cursor > 0 el skip() existente ya bastaba.
  //  (c) exec existente sin complete → se deriva SIEMPRE del largo de la orden.
  // Si el reto está resuelto, no se toca nada (recap, legacy y XP quedan intactos).
  fix(st, cfg, solved, env) {
    st.exec = st.exec ?? null;
    if (solved || !Array.isArray(st.order)) return st;
    const bc = env?.mission?.puzzles?.[cfg.execBoard];
    if (bc && !st.exec && st.order.length > 0) {
      const sim = simulateRoute(cfg.tiras, { cols: bc.cols, rows: bc.rows, start: bc.start, shelves: bc.shelves, specials: bc.specials, goal: bc.goal }, st.order);
      st.exec = { ...sim, cursor: 0, phase: 'playing', skipTo: sim.footprints.length, complete: st.order.length === cfg.tiras.length };
    } else if (st.exec) {
      if (st.exec.complete == null) st.exec.complete = st.order.length === cfg.tiras.length;
      if (st.exec.skipTo == null && st.exec.phase === 'playing' && !(st.exec.cursor > 0)) st.exec.skipTo = st.exec.footprints.length;
    }
    return st;
  },

  render(ctx, cfg, st, id) {
    const B = byId(cfg);
    const TE = ctx.mission.puzzles[cfg.execBoard].texts.exec;
    const n = cfg.tiras.length;
    const ex = st.exec;
    const playing = ex?.phase === 'playing';

    // Recap solo si el sello es honesto: orden completa que terminó en G2 (o saves migradas sin exec).
    // «Reabrir la carpeta» deja reintentar sin cerrar el reto (el compartimento manda).
    if (ctx.m.solved[id] && !st.reopened && (!ex || ex.result.status === 'goal')) {
      const reopenRow = `<div class="row">${btn('Reabrir la carpeta', { action: 'routeorder.reopen', cls: 'btn btn--quiet btn--small', icon: 'book-open-text' })}</div>`;
      const fr = ex?.frames;
      if (fr) {
        // Recap armado del paseo real: los frames son el recuerdo del paseo ejecutado.
        const chain = fr.map((f, i) => {
          const t = B[f.stripId];
          const clip = i > 0 && fr[i - 1].endsAt === f.cells[0] ? `<li class="ro__clip" aria-hidden="true"></li>` : '';
          return clip + `<li class="tl__slot is-filled is-sealed" data-fx="ro-seal-${i}"><span class="tl__n">${f.n}</span><span>${esc(f.text)}</span><span class="ro__move" aria-hidden="true">${t.count} ${ARROW[t.dir]} ${t.dir[0].toUpperCase() + t.dir.slice(1)}</span></li>`;
        }).join('');
        const seq = [ctx.mission.puzzles[cfg.execBoard].start, ...fr.map((f) => f.endsAt)].join(' → ');
        return `<ol class="tl tl--ro is-done">${chain}</ol><div class="ro__clip-seal" aria-hidden="true">${icon('seal-check')}</div>${feedback(`¡La orden funcionó! ${seq} · compartimento en ${fr[fr.length - 1].endsAt}.`, true, 'solved-' + id)}${reopenRow}`;
      }
      const chain = cfg.answer.map((k, i) => {
        const t = B[k];
        const clip = i > 0 && B[cfg.answer[i - 1]].to === t.from ? `<li class="ro__clip" aria-hidden="true"></li>` : '';
        return clip + `<li class="tl__slot is-filled is-sealed" data-fx="ro-seal-${i}"><span class="tl__n">${i + 1}</span><span>${esc(t.text)}</span><span class="ro__move" aria-hidden="true">${t.count} ${ARROW[t.dir]} ${t.dir[0].toUpperCase() + t.dir.slice(1)}</span></li>`;
      }).join('');
      const seq = [B[cfg.answer[0]].from, ...cfg.answer.map((k) => B[k].to)].join(' → ');
      return `<ol class="tl tl--ro is-done">${chain}</ol><div class="ro__clip-seal" aria-hidden="true">${icon('seal-check')}</div>${feedback(`¡La orden quedó completa! ${seq}. Con este rumbo podemos entrar al plano.`, true, 'solved-' + id)}${reopenRow}`;
    }
    if (!st.intro) {
      return `<div class="ro__intro" data-fx="ro-intro">
        <h3>${esc(cfg.intro.title)}</h3>
        ${cfg.intro.paras.map((p) => `<p>${esc(p)}</p>`).join('')}
        <blockquote class="ro__quote">${esc(cfg.intro.quote)}</blockquote>
        <div class="row">${btn('Comenzar', { action: 'routeorder.begin', cls: 'btn btn--gold', icon: 'archive' })}</div>
        ${say('cucho', 'jugueton', '¡Miau! Yo atrapé una tira con la pata… la guardo con mucho cuidado hasta que la ordenemos.')}
      </div>`;
    }
    // Nota bajo la lista cuando el paseo concluyó (fase done) — aria-live amable, sin shake:
    //  (i)  avance válido: Cucho avanzó y quedan tiras por colocar (NO es error);
    //  (ii) bloqueo real: estantería, borde o viento (textos existentes);
    //  (iii) orden completa sin llegar a G2: reordena (reorderNote);
    //  y el paseo parcial que pisó G2: noGoalNote (sin abrir, sin XP hasta orden completa).
    let nota = '', warn = false;
    if (ex?.phase === 'done') {
      const r = ex.result;
      if (r.status === 'goal') { if (!ex.complete) nota = TE.noGoalNote; }
      else if (r.status === 'blocked' || r.status === 'wind') { nota = failMsgOf(ex, TE); warn = true; }
      else if (ex.complete) { nota = cfg.reorderNote; warn = true; }
      else nota = fmt(TE.avance, { pos: r.pos, n: n - st.order.length });
    }
    const slots = Array.from({ length: n }, (_, i) => {
      const k = st.order[i];
      if (!k) return `<li class="tl__slot"><span class="tl__n">${i + 1}</span><span class="tl__empty">${i === st.order.length && !playing ? 'Toca la siguiente tira' : ''}</span></li>`;
      const t = B[k];
      const clip = i > 0 && B[st.order[i - 1]].to === t.from ? `<li class="ro__clip" aria-hidden="true"></li>` : '';
      return clip + `<li class="tl__slot is-filled"><button type="button" data-action="routeorder.remove" data-arg="${k}" ${playing ? 'disabled' : ''} aria-label="Quitar la tira ${i + 1}, ${esc(t.text)}, de la orden"><span class="tl__n">${i + 1}</span><span>${esc(t.text)}</span><span class="ro__move" aria-hidden="true">${t.count} ${ARROW[t.dir]} ${t.dir[0].toUpperCase() + t.dir.slice(1)}</span>${icon('x', 'tl__x')}</button></li>`;
    }).join('');
    const pool = st.pool.filter((k) => !st.order.includes(k)).map((k) => B[k]);
    return `${nota ? `<p class="guide${warn ? ' ro__note' : ''}" role="status">${esc(nota)}</p>` : ''}
      <p class="guide">${esc(cfg.guide)}</p>
      <p class="ro__rose" aria-hidden="true" title="Rosa de los vientos">${ROSE}</p>
      <ol class="tl tl--ro" data-fx="ro-track" aria-label="Orden de conservación, ${st.order.length} de ${n} tiras colocadas">${slots}</ol>
      ${pool.length ? `<div class="tl__pool">${pool.map((t) => `<button type="button" class="tcard" data-action="routeorder.add" data-arg="${t.id}" ${playing ? 'disabled' : ''} aria-label="Añadir la tira: ${esc(t.text)}"><span class="ro__move">${t.count} ${ARROW[t.dir]}</span><span>${esc(t.text)}</span>${icon('plus', 'ic--trail')}</button>`).join('')}</div>` : ''}
      <div class="row">
        ${btn('Reiniciar', { action: 'routeorder.clear', icon: 'arrow-counter-clockwise', disabled: !st.order.length || playing })}
      </div>
      <details class="ro__truco"><summary>${icon('lightbulb')} <span>${esc(cfg.truco.summary)}</span></summary><p>${esc(cfg.truco.text)}</p></details>
      ${feedback(ctx.m.feedback[id], false, 'fb-' + id)}`;
  },

  actions: {
    begin(ctx, a, el, cfg, st, id) {
      st.intro = true; delete ctx.m.feedback[id];
      ctx.update('La carpeta de Inés está sobre la mesa.');
      refocus(cfg, st, id);
    },
    reopen(ctx, a, el, cfg, st, id) {
      st.reopened = true; delete ctx.m.feedback[id];
      ctx.update('La carpeta está abierta de nuevo: puedes reordenar las tiras.');
      refocus(cfg, st, id);
    },
    add(ctx, k, el, cfg, st, id) {
      if (!k || st.order.includes(k) || st.order.length >= cfg.tiras.length || st.exec?.phase === 'playing') return;
      st.order.push(k); delete ctx.m.feedback[id];
      ctx.sfx.tap();
      startExec(ctx, cfg, st, true);   // repinta lo ya visto y anima la tira recién colocada
      // El tick del paseo (grid-path.js mountExec) es el ÚNICO anunciador de tiras animadas
      // (mount parte de st.an = -1 y el primer tick reanuncia la tira colocada): anunciar aquí
      // la duplicaría y, cuando la colocación concluye el reto, taparía el anuncio de XP.
      ctx.update('');                  // el render monta el nuevo paseo (plano de la derecha)
    },
    remove(ctx, k, el, cfg, st, id) {
      if (st.exec?.phase === 'playing' || !st.order.includes(k)) return;
      st.order = st.order.filter((x) => x !== k); delete ctx.m.feedback[id];
      ctx.sfx.tap();
      if (!st.order.length) {
        st.exec = null;
        resetBoard(ctx, cfg);          // el plano vuelve a la entrada, sin rastro
        ctx.update('La carpeta quedó sin tiras: el plano volvió a la entrada.');
      } else {
        startExec(ctx, cfg, st, false); // al quitar no se anima NADA: ruta nueva completa, al instante
        ctx.update('Tira quitada de la orden: el plano repinta la ruta al instante.');
      }
      refocus(cfg, st, id);
    },
    clear(ctx, a, el, cfg, st, id) {
      st.order = []; st.exec = null; delete ctx.m.feedback[id];
      resetBoard(ctx, cfg);
      ctx.update('La carpeta quedó sin tiras: el plano volvió a la entrada.');
      refocus(cfg, st, id);
    },
  },
};
