// «Ordena la orden de conservación» · Fase 1 de «El plano del archivo» (Caso 01).
// La ruta ejecutada: el orden que la jugadora deja en la carpeta NO se juzga aquí —
// se simula una sola vez (route-exec.js) y Cucho lo ejecuta en el tablero: el plano es el juez.
// cfg: { tiras:[{id,from,dir,count,to,text,tag}] (el ROUTE maestro de la misión, nunca mutado),
//        answer:[ids] (referencia del encadenado canónico), execBoard:'maze' (cfg del tablero),
//        executing, reorderNote, guide, intro:{title, paras[], quote}, truco:{summary,text} }
// st:  { intro:boolean, order:[ids colocados], pool:[ids barajados],
//        exec: null | { frames, footprints, result, cursor, phase: 'playing'|'done' } }
import { icon, esc, say, btn, feedback } from '../core/ui.js';
import { simulateRoute } from './route-exec.js';

const ARROW = { norte: '↑', sur: '↓', este: '→', oeste: '←' };
const ROSE = 'N ↑ · S ↓ · E → · O ←';

const byId = (cfg) => Object.fromEntries(cfg.tiras.map((t) => [t.id, t]));
function shuffled(cfg) {
  const s = cfg.tiras.map((t) => t.id);
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  // Nunca inicia ya ordenado (Review Focus 6); con 6 ids únicos el reverso nunca es el answer.
  return s.join() === cfg.answer.join() ? s.reverse() : s;
}

const focusIn = (id, sel) => { const el = document.querySelector(`#main [data-puzzle="${id}"] ${sel}`); if (el) el.focus({ preventScroll: false }); };
const refocus = (cfg, st, id) => {
  if (st.exec?.phase === 'playing') return; // el plano tiene la palabra; sin foco en la carpeta
  focusIn(id, st.order.length >= cfg.tiras.length ? '[data-action="routeorder.check"]' : '.tl__pool .tcard:first-of-type');
};

export default {
  init: (cfg) => ({ intro: false, order: [], pool: shuffled(cfg), exec: null }),
  fix: (st, cfg, solved) => { st.exec = st.exec ?? null; return st; },

  render(ctx, cfg, st, id) {
    const B = byId(cfg);
    if (st.exec?.phase === 'playing') {
      return `<div class="ro__fold" data-fx="ro-fold"><p class="guide">${esc(cfg.executing)}</p></div>`;
    }
    // Recap solo si el sello es honesto: orden guardada que terminó en G2 (o saves migradas sin exec).
    // «Reabrir la carpeta» deja reintentar sin cerrar el reto (el compartimento manda).
    if (ctx.m.solved[id] && !st.reopened && (!st.exec || st.exec.result.status === 'goal')) {
      const reopenRow = `<div class="row">${btn('Reabrir la carpeta', { action: 'routeorder.reopen', cls: 'btn btn--quiet btn--small', icon: 'book-open-text' })}</div>`;
      const fr = st.exec?.frames;
      if (fr) {
        const chain = fr.map((f, i) => {
          const t = B[f.stripId];
          const clip = i > 0 && fr[i - 1].endsAt === f.expectedFrom ? `<li class="ro__clip" aria-hidden="true"></li>` : '';
          return clip + `<li class="tl__slot is-filled is-sealed" data-fx="ro-seal-${i}"><span class="tl__n">${f.n}</span><span class="ro__tag">${esc(t.tag)}</span><span>${esc(t.text)}</span><span class="ro__move" aria-hidden="true">${t.count} ${ARROW[t.dir]} ${t.dir[0].toUpperCase() + t.dir.slice(1)}</span></li>`;
        }).join('');
        const seq = [fr[0].actualFrom, ...fr.map((f) => f.endsAt)].join(' → ');
        return `<ol class="tl tl--ro is-done">${chain}</ol><div class="ro__clip-seal" aria-hidden="true">${icon('seal-check')}</div>${feedback(`¡La orden funcionó! ${seq} · compartimento en ${fr[fr.length - 1].endsAt}.`, true, 'solved-' + id)}${reopenRow}`;
      }
      const chain = cfg.answer.map((k, i) => {
        const t = B[k];
        const clip = i > 0 && B[cfg.answer[i - 1]].to === t.from ? `<li class="ro__clip" aria-hidden="true"></li>` : '';
        return clip + `<li class="tl__slot is-filled is-sealed" data-fx="ro-seal-${i}"><span class="tl__n">${i + 1}</span><span class="ro__tag">${esc(t.tag)}</span><span>${esc(t.text)}</span><span class="ro__move" aria-hidden="true">${t.count} ${ARROW[t.dir]} ${t.dir[0].toUpperCase() + t.dir.slice(1)}</span></li>`;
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
    const n = cfg.tiras.length;
    const slots = Array.from({ length: n }, (_, i) => {
      const k = st.order[i];
      if (!k) return `<li class="tl__slot"><span class="tl__n">${i + 1}</span><span class="tl__empty">${i === st.order.length ? 'Toca la siguiente tira' : ''}</span></li>`;
      const t = B[k];
      const clip = i > 0 && B[st.order[i - 1]].to === t.from ? `<li class="ro__clip" aria-hidden="true"></li>` : '';
      return clip + `<li class="tl__slot is-filled"><button type="button" data-action="routeorder.remove" data-arg="${k}" aria-label="Quitar la tira ${t.tag}, ${t.text}, de la posición ${i + 1}"><span class="tl__n">${i + 1}</span><span class="ro__tag">${esc(t.tag)}</span><span>${esc(t.text)}</span><span class="ro__move" aria-hidden="true">${t.count} ${ARROW[t.dir]} ${t.dir[0].toUpperCase() + t.dir.slice(1)}</span>${icon('x', 'tl__x')}</button></li>`;
    }).join('');
    const pool = st.pool.filter((k) => !st.order.includes(k)).map((k) => B[k]);
    return `${st.exec?.phase === 'done' && st.exec.result.status !== 'goal' ? `<p class="guide ro__note">${esc(cfg.reorderNote)}</p>` : ''}
      <p class="guide">${esc(cfg.guide)}</p>
      <p class="ro__rose" aria-hidden="true" title="Rosa de los vientos">${ROSE}</p>
      <ol class="tl tl--ro" data-fx="ro-track" aria-label="Orden de conservación, ${st.order.length} de ${n} tiras colocadas">${slots}</ol>
      ${pool.length ? `<div class="tl__pool">${pool.map((t) => `<button type="button" class="tcard" data-action="routeorder.add" data-arg="${t.id}" aria-label="Añadir la tira: ${esc(t.tag)}, ${esc(t.text)}"><span class="ro__tag">${esc(t.tag)}</span><span class="ro__move">${t.count} ${ARROW[t.dir]}</span><span>${esc(t.text)}</span>${icon('plus', 'ic--trail')}</button>`).join('')}</div>` : ''}
      <div class="row">
        ${btn('Comprobar la orden', { action: 'routeorder.check', cls: 'btn btn--primary', icon: 'check', disabled: st.order.length !== n, attrs: 'autofocus title="Cucho ejecutará la orden en el plano"' })}
        ${btn('Reiniciar', { action: 'routeorder.clear', icon: 'arrow-counter-clockwise', disabled: !st.order.length })}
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
      if (!k || st.order.includes(k) || st.order.length >= cfg.tiras.length) return;
      st.order.push(k); delete ctx.m.feedback[id];
      ctx.fx.mark('ro-track'); ctx.sfx.tap();
      const t = cfg.tiras.find((x) => x.id === k);
      ctx.update(`${t.tag}: ${t.text} · tiras colocadas: ${st.order.length} de ${cfg.tiras.length}`);
      refocus(cfg, st, id);
    },
    remove(ctx, k, el, cfg, st, id) {
      st.order = st.order.filter((x) => x !== k); delete ctx.m.feedback[id];
      ctx.sfx.tap(); ctx.update('Tira quitada de la orden');
      refocus(cfg, st, id);
    },
    clear(ctx, a, el, cfg, st, id) { st.order = []; delete ctx.m.feedback[id]; ctx.update('La orden quedó sin tiras colocadas'); },
    check(ctx, a, el, cfg, st, id) {
      if (st.order.length !== cfg.tiras.length) return;
      const bc = ctx.mission.puzzles[cfg.execBoard];
      const board = { cols: bc.cols, rows: bc.rows, start: bc.start, shelves: bc.shelves, specials: bc.specials, goal: bc.goal };
      // Se simula UNA vez; el orden guardado es el que Cucho ejecutará, tal como quedó.
      st.exec = { ...simulateRoute(cfg.tiras, board, st.order), cursor: 0, phase: 'playing' };
      st.reopened = false;                 // una nueva ejecución vuelve a poder sellar la carpeta
      delete ctx.m.feedback[id];
      ctx.update('Cucho está siguiendo la orden en el plano.');
    },
  },
};
