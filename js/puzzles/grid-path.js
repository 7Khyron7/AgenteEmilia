// «El plano del archivo» · tablero de N×N donde Cucho sigue instrucciones paso a paso.
// cfg: { cols:[...], rows:[...], start, goal?, steps:[{ text, to }], shelves:[celdas], specials:{ celda: 'charco'|'raton'|'viento'|'escalera' },
//        exec: 'ruta' (modo «la ruta ejecutada»), art: { bg, tokens:{...}, goal }, texts:{...}, texts.exec:{...}, hints, coach }
// Casillas especiales (nunca restan puntos): charco = retrocede 2 · ratón = vuelve a la última casilla segura ·
// viento = vuelve a la entrada · escalera = atajo al destino del paso actual.
// Tres modos (según cfg.exec y el estado del puzzle apuntado):
//  EXEC    — hay paseo precalculado (route-exec.js, en st de M.p[cfg.exec].exec): el tablero lo revela tira por
//            tira (~500 ms/casilla), con banner de contraste, «Saltar animación» y SIN controles manuales.
//  PENDING — la carpeta del reto apuntado aún no comprobó su orden: tablero quieto en la entrada, sin pad.
//  LEGACY  — puzzle sin cfg.exec, o partida migrada (solved.ruta sin exec): el mapa consume cfg.steps y la
//            jugadora mueve a Cucho casilla a casilla, como siempre (saves antiguas nunca se rompen).
import { icon, esc } from '../core/ui.js';
import { fogGrid } from '../core/fog.js';

const DIRS = { n: [0, -1, 'norte'], s: [0, 1, 'sur'], e: [1, 0, 'este'], o: [-1, 0, 'oeste'] };
const KEY_DIR = { ArrowUp: 'n', ArrowDown: 's', ArrowRight: 'e', ArrowLeft: 'o' };
const FX = {
  charco: { label: 'Charco de la filtración', short: 'Cucho se resbala y retrocede 2 casillas.', msg: '¡Splash! Cucho se resbala en el charco y retrocede dos casillas.', mood: 'dormilon' },
  raton: { label: 'Ratón de juguete', short: 'Cucho se distrae y vuelve a la última casilla segura.', msg: '¡Un ratón de juguete! Cucho se distrae y vuelve a la última casilla segura.', mood: 'jugueton' },
  viento: { label: 'Corriente de aire', short: 'Cucho vuelve a la entrada (hay una sola).', msg: '¡Una corriente de aire! Cucho vuelve a la entrada. No pasa nada: repasemos los pasos desde el principio.', mood: 'curioso' },
  escalera: { label: 'Escalera rodante', short: 'Un atajo: lleva al final del paso actual.', msg: '¡Una escalera rodante! Cucho se sube y llega rodando al destino de este paso.', mood: 'jugueton' },
};

const STEP_MS = 500;              // ritmo por casilla (450–550 ms según la especificación)
const fmt = (tpl, map = {}) => String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (map[k] != null ? map[k] : ''));

const xy = (cfg, cell) => [cfg.cols.indexOf(cell[0]), cfg.rows.indexOf(Number(cell.slice(1)))];
const cellOf = (cfg, x, y) => cfg.cols[x] + cfg.rows[y];
const inside = (cfg, x, y) => x >= 0 && y >= 0 && x < cfg.cols.length && y < cfg.rows.length;

// Límites acumulados de ticks por tira, para saber a qué tira pertenece cada casilla revelada.
const boundsOf = (ex) => { const b = []; let acc = 0; for (const f of ex.frames) { acc += f.ticks?.length ?? 0; b.push(acc); } return b; };
const stripIdxOf = (b, idx) => { for (let i = 0; i < b.length; i++) if (idx < b[i]) return i; return b.length; };
const failMsgOf = (ex, T) => {
  if (ex.result.status === 'blocked') {
    const f = ex.frames.find((fr) => fr.status === 'blocked');
    return f?.block === 'borde' ? T.blockedEdge : fmt(T.blockedShelf, { cell: f?.cell });
  }
  if (ex.result.status === 'wind') return T.wind;
  if (ex.result.status === 'incomplete') return fmt(T.incomplete, { pos: ex.result.pos });
  return '';
};

export default {
  init: (cfg) => ({ pos: cfg.start, trail: [cfg.start], step: 0, safe: cfg.start, msg: '', fx: '', moves: 0, hint: false }),

  // Partidas de la versión anterior (plano 3×3) o ya resueltas
  fix(st, cfg, solved) {
    if (typeof st?.step === 'number' && cfg.cols.includes(st.pos?.[0])) return st;
    const fresh = this.init(cfg);
    if (solved) { const goal = (cfg.goal || cfg.steps[cfg.steps.length - 1].to); Object.assign(fresh, { step: cfg.steps.length, pos: goal, trail: [cfg.start, goal], safe: goal }); }
    return fresh;
  },

  // ¿Qué modo le toca? EXEC / PENDING / LEGACY (ver cabecera).
  modeOf(ctx, cfg) {
    if (!cfg.exec) return 'legacy';
    const rp = ctx.m.p?.[cfg.exec];
    if (rp?.exec) return 'exec';
    return ctx.m.solved?.[cfg.exec] ? 'legacy' : 'pending';
  },

  render(ctx, cfg, st, id) {
    return `<div class="gpath" data-gpath>${this.inner(ctx, cfg, st, id)}</div>`;
  },

  inner(ctx, cfg, st, id) {
    const mode = this.modeOf(ctx, cfg);
    if (mode === 'exec') return this.exInner(ctx, cfg, st, id);
    if (mode === 'pending') return this.pendingInner(ctx, cfg, st);
    return this.legacyInner(ctx, cfg, st, id);
  },

  exInner(ctx, cfg, st, id) {
    const T = cfg.texts.exec;
    const ex = ctx.m.p[cfg.exec].exec;
    const playing = ex.phase === 'playing', done = ex.phase === 'done', opened = !!ctx.m.solved[id];
    const goal = ex.result.status === 'goal';
    const n = cfg.cols.length, m = cfg.rows.length;
    const fg = !done ? fogGrid(cfg.cols, cfg.rows, st.trail, st.pos, {}) : null;
    const fogState = (c) => (fg ? (fg.visible.has(c) ? 'is-visible' : fg.explored.has(c) ? 'is-explored' : 'is-fog') : '');
    const cells = [];
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
      const c = cellOf(cfg, x, y), sp = cfg.specials[c];
      const fog = fogState(c);
      const cls = ['gp__cell', fog, cfg.shelves.includes(c) ? 'is-shelf' : '', st.trail.includes(c) ? 'is-trail' : '', c === cfg.goal ? 'is-goal' : ''].filter(Boolean).join(' ');
      const tok = sp && (!cfg.fog || fog !== 'is-fog') ? `<img src="${cfg.art.tokens[sp]}" alt="" class="gp__tok">` : '';
      // En la niebla el tooltip no delata qué casilla especial hay debajo.
      cells.push(`<div class="${cls}" data-cell="${c}" title="${c}${sp && (!cfg.fog || fog !== 'is-fog') ? ' · ' + FX[sp].label : ''}">${tok}</div>`);
    }
    const [px, py] = xy(cfg, st.pos);
    // Banner superior: tira activa + badge de contraste en tiempo real; la falla se atenúa con «Volver a la carpeta».
    const cf = ex.frames[Math.min(st.step < 0 ? 0 : st.step, ex.frames.length - 1)];
    const showBanner = playing || (done && !goal && !opened);
    const banner = showBanner ? `<div class="gp__exec${st.bannerDim ? ' gp__exec--dim' : ''}">
      <span class="gp__exec__strip">${esc(fmt(T.banner, { n: playing ? cf.n : ex.frames.length, t: ex.frames.length }))}</span>
      ${playing ? `<span class="gp__exec__badge ${cf.mismatch ? 'is-warn' : 'is-ok'}" data-contrast>${esc(fmt(cf.mismatch ? T.contrast : T.matchOk, { e: cf.expectedFrom, a: cf.actualFrom }))}</span>`
               : `<span class="gp__exec__badge is-warn">${ex.result.passedGoal ? `${esc(T.passedGoal)} ` : ''}${esc(failMsgOf(ex, T))}</span>`}
    </div>` : '';
    const steps = ex.frames.map((f, i) => {
      const okDone = f.status === 'ok';
      const cls = done ? (okDone ? 'is-done' : 'is-blocked') : i < st.step ? 'is-done' : i === st.step ? 'is-now' : '';
      const badge = f.mismatch ? `<span class="gp__exec__badge is-warn">${esc(fmt(T.contrast, { e: f.expectedFrom, a: f.actualFrom }))}</span>` : '';
      const mark = f.status === 'blocked' ? `<span class="gp__exec__badge is-warn">${esc(f.block === 'borde' ? T.blockedEdge : fmt(T.blockedShelf, { cell: f.cell }))}</span>` : f.status === 'wind' ? `<span class="gp__exec__badge is-warn">${esc(T.wind)}</span>` : '';
      return `<li class="${cls}">${icon(done ? (okDone ? 'check' : 'x') : i < st.step ? 'check' : i === st.step ? 'arrow-right' : 'circle')}<span>${esc(f.text)}</span>${badge || mark}</li>`;
    }).join('');
    const status = done
      ? (goal ? cfg.texts.arrived : failMsgOf(ex, T))
      : `${fmt(T.banner, { n: cf.n, t: ex.frames.length })} · Cucho está en ${st.pos}`;
    const pad = ['n', 'o', 'e', 's'].map((d) => `<button type="button" class="gp__btn gp__btn--${d}" data-gp="${d}" aria-label="Mover a Cucho al ${DIRS[d][2]}" disabled>${icon({ n: 'arrow-up', s: 'arrow-down', e: 'arrow-right', o: 'arrow-left' }[d])}</button>`).join('');
    return `<div class="gp__wrap">
      ${banner}
      <div class="gp__map" style="background-image:url('${cfg.art.bg}')">
        <div class="gp__cols" aria-hidden="true">${cfg.cols.map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="gp__rows" aria-hidden="true">${cfg.rows.map((r) => `<span>${r}</span>`).join('')}</div>
        <div class="gp__board" tabindex="0" role="application" aria-label="Plano del archivo en ejecución, ${n} columnas y ${m} filas. Las tiras se ejecutan una a una." style="--n:${n};--m:${m}">
          ${cells.join('')}
          <img class="gp__cucho ${st.fx ? 'is-' + st.fx : ''}" src="${cfg.art.tokens.cucho}" alt="" style="--x:${px};--y:${py}">
          ${goal && done ? `<img class="gp__goalart" src="${cfg.art.goal}" alt="" style="--x:${px};--y:${py}">` : ''}
        </div>
      </div>
      <div class="gp__side">
        <h4>${icon('map-trifold')} ${cfg.texts.stepsTitle}</h4>
        <details class="gp__steps-fold"${done ? ' open' : ''}><summary>${done ? 'Ruta completada: las tiras ejecutadas.' : `Tira ${Math.max(cf.n, 1)} de ${ex.frames.length}: ${cf.text}`}</summary><ol class="gp__steps">${steps}</ol></details>
        <p class="gp__status" aria-live="polite">${status}</p>
        <span class="gp__alert" role="alert" aria-live="assertive">${st.alert || ''}</span>
        <div class="row">
          ${playing ? `<button type="button" class="btn btn--quiet btn--small" data-gp="skip">${icon('arrow-right')}<span>${esc(T.skip)}</span></button>` : ''}
          ${done && goal && !opened ? `<button type="button" class="btn btn--gold" data-gp="open">${icon('archive')}<span>${esc(cfg.texts.open)}</span></button>` : ''}
          ${done && !goal ? `<button type="button" class="btn btn--primary" data-gp="folder">${icon('book-open-text')}<span>${esc(T.back)}</span></button>` : ''}
          ${opened ? `<span class="tag tag--good">${icon('check')}${cfg.texts.opened}</span>` : ''}
        </div>
        <details class="gp__legend"><summary>¿Qué son las casillas especiales?</summary><ul>${Object.entries(FX).map(([k, f]) => `<li><img src="${cfg.art.tokens[k]}" alt="" width="28" height="28"><span><strong>${f.label}.</strong> ${f.short}</span></li>`).join('')}<li><img src="${cfg.art.tokens.seguro}" alt="" width="28" height="28"><span><strong>Sujetalibros.</strong> Casilla segura: ahí termina cada paso bien hecho.</span></li></ul></details>
      </div>
    </div>`;
  },

  pendingInner(ctx, cfg, st) {
    const T = cfg.texts.exec;
    const n = cfg.cols.length, m = cfg.rows.length;
    const fg = cfg.fog ? fogGrid(cfg.cols, cfg.rows, st.trail, st.pos, {}) : null;
    const fogState = (c) => (fg ? (fg.visible.has(c) ? 'is-visible' : fg.explored.has(c) ? 'is-explored' : 'is-fog') : '');
    const cells = [];
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
      const c = cellOf(cfg, x, y), sp = cfg.specials[c];
      const fog = fogState(c);
      const cls = ['gp__cell', fog, cfg.shelves.includes(c) ? 'is-shelf' : '', c === cfg.goal ? 'is-goal' : ''].filter(Boolean).join(' ');
      cells.push(`<div class="${cls}" data-cell="${c}" title="${c}"></div>`);
    }
    const [px, py] = xy(cfg, st.pos);
    return `<div class="gp__wrap">
      <div class="gp__map" style="background-image:url('${cfg.art.bg}')">
        <div class="gp__cols" aria-hidden="true">${cfg.cols.map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="gp__rows" aria-hidden="true">${cfg.rows.map((r) => `<span>${r}</span>`).join('')}</div>
        <div class="gp__board" tabindex="0" role="application" aria-label="Plano del archivo, ${n} columnas y ${m} filas, esperando la orden." style="--n:${n};--m:${m}">
          ${cells.join('')}
          <img class="gp__cucho" src="${cfg.art.tokens.cucho}" alt="" style="--x:${px};--y:${py}">
        </div>
      </div>
      <div class="gp__side">
        <h4>${icon('map-trifold')} ${cfg.texts.stepsTitle}</h4>
        <p class="gp__status" aria-live="polite">${esc(T.pending)}</p>
      </div>
    </div>`;
  },

  legacyInner(ctx, cfg, st, id) {
    return this._inner(ctx, cfg, st, id);
  },

  _inner(ctx, cfg, st, id) {
    const done = st.step >= cfg.steps.length, opened = !!ctx.m.solved[id];
    const n = cfg.cols.length, m = cfg.rows.length;
    const target = !done ? cfg.steps[st.step].to : null;
    const safes = new Set([cfg.start, ...cfg.steps.slice(0, st.step).map((s) => s.to)]);
    const trail = new Set(st.trail);
    // Niebla: visible = pos + vecinas + extra (entrada, pista activa); explored = trail \ visible.
    const fg = cfg.fog && !done ? fogGrid(cfg.cols, cfg.rows, st.trail, st.pos, { extra: [cfg.start, ...(st.hint && target ? [target] : [])] }) : null;
    const fogState = (c) => (fg ? (fg.visible.has(c) ? 'is-visible' : fg.explored.has(c) ? 'is-explored' : 'is-fog') : '');
    const cells = [];
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
      const c = cellOf(cfg, x, y), sp = cfg.specials[c];
      const fog = fogState(c);
      const cls = ['gp__cell', fog, cfg.shelves.includes(c) ? 'is-shelf' : '', trail.has(c) ? 'is-trail' : '', st.hint && c === target ? 'is-hint' : '', c === cfg.steps[cfg.steps.length - 1].to ? 'is-goal' : ''].filter(Boolean).join(' ');
      const tok = sp ? `<img src="${cfg.art.tokens[sp]}" alt="" class="gp__tok">` : safes.has(c) && c !== cfg.start ? `<img src="${cfg.art.tokens.seguro}" alt="" class="gp__tok gp__tok--safe">` : '';
      // En la niebla el tooltip no delata qué casilla especial hay debajo.
      cells.push(`<div class="${cls}" data-cell="${c}" title="${c}${sp && fog !== 'is-fog' ? ' · ' + FX[sp].label : ''}">${tok}</div>`);
    }
    const [px, py] = xy(cfg, st.pos);
    const steps = cfg.steps.map((s, i) => `<li class="${i < st.step ? 'is-done' : i === st.step ? 'is-now' : ''}">${icon(i < st.step ? 'check' : i === st.step ? 'arrow-right' : 'circle')}<span>${s.text}</span></li>`).join('');
    const pad = ['n', 'o', 'e', 's'].map((d) => `<button type="button" class="gp__btn gp__btn--${d}" data-gp="${d}" aria-label="Mover a Cucho al ${DIRS[d][2]}" ${done ? 'disabled' : ''}>${icon({ n: 'arrow-up', s: 'arrow-down', e: 'arrow-right', o: 'arrow-left' }[d])}</button>`).join('');
    const status = done ? cfg.texts.arrived : st.msg || `Cucho está en ${st.pos}. Paso ${st.step + 1}: ${cfg.steps[st.step].text}`;
    const fogNote = cfg.fog && !done ? ' La niebla oculta varios pasillos; avanzar los revela.' : '';
    const foldSummary = done ? 'Ruta completada: las seis tiras ordenadas.' : `Tira ${st.step + 1} de ${cfg.steps.length}: ${cfg.steps[st.step].text}`;
    return `<div class="gp__wrap">
      <div class="gp__map" style="background-image:url('${cfg.art.bg}')">
        <div class="gp__cols" aria-hidden="true">${cfg.cols.map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="gp__rows" aria-hidden="true">${cfg.rows.map((r) => `<span>${r}</span>`).join('')}</div>
        <div class="gp__board" tabindex="0" role="application" aria-label="Plano del archivo, ${n} columnas de ${cfg.cols[0]} a ${cfg.cols[n - 1]} y ${m} filas de ${cfg.rows[0]} a ${cfg.rows[m - 1]}.${fogNote} Usa las flechas para mover a Cucho." style="--n:${n};--m:${m}">
          ${cells.join('')}
          <img class="gp__cucho ${st.fx ? 'is-' + st.fx : ''}" src="${cfg.art.tokens.cucho}" alt="" style="--x:${px};--y:${py}">
          ${done ? `<img class="gp__goalart" src="${cfg.art.goal}" alt="" style="--x:${px};--y:${py}">` : ''}
        </div>
      </div>
      <div class="gp__side">
        <h4>${icon('map-trifold')} ${cfg.texts.stepsTitle}</h4>
        <details class="gp__steps-fold"${done ? ' open' : ''}><summary>${foldSummary}</summary><ol class="gp__steps">${steps}</ol></details>
        <p class="gp__status" aria-live="polite">${status}</p>
        <span class="gp__alert" role="alert" aria-live="assertive">${st.alert || ''}</span>
        ${done ? '' : `<div class="gp__pad">${pad}</div>`}
        <div class="row">${opened ? `<span class="tag tag--good">${icon('check')}${cfg.texts.opened}</span>` : done ? `<button type="button" class="btn btn--gold" data-gp="open">${icon('archive')}<span>${cfg.texts.open}</span></button>` : `<button type="button" class="btn btn--quiet btn--small" data-gp="hint">${icon('paw-print')}<span>${st.hint ? 'Ocultar la pista' : 'Pista de Cucho: ¿dónde termina este paso?'}</span></button>`}</div>
        <details class="gp__legend"><summary>¿Qué son las casillas especiales?</summary><ul>${Object.entries(FX).map(([k, f]) => `<li><img src="${cfg.art.tokens[k]}" alt="" width="28" height="28"><span><strong>${f.label}.</strong> ${f.short}</span></li>`).join('')}<li><img src="${cfg.art.tokens.seguro}" alt="" width="28" height="28"><span><strong>Sujetalibros.</strong> Casilla segura: ahí termina cada paso bien hecho.</span></li></ul></details>
      </div>
    </div>`;
  },

  mount(ctx, cfg, st, el) {
    const mode = this.modeOf(ctx, cfg);
    if (mode === 'exec') return this.mountExec(ctx, cfg, st, el);
    if (mode === 'pending') return; // tablero quieto: nada que mover hasta comprobar la carpeta
    this.mountLegacy(ctx, cfg, st, el);
  },

  mountExec(ctx, cfg, st, el) {
    const host = el.querySelector('[data-gpath]');
    if (!host) return;
    const T = cfg.texts.exec;
    const ex = ctx.m.p[cfg.exec].exec;
    const redraw = () => { if (host.isConnected) host.innerHTML = this.exInner(ctx, cfg, st, el.dataset.puzzle); };
    const focusSel = (sel) => requestAnimationFrame(() => document.querySelector(sel)?.focus());

    const applyAll = () => {
      let lastFx = '';
      for (let i = ex.cursor; i < ex.footprints.length; i++) {
        const fp = ex.footprints[i];
        st.pos = fp.cell; st.trail.push(fp.cell);
        if (fp.fx) lastFx = fp.fx;
      }
      st.fx = lastFx;
      ex.cursor = ex.footprints.length;
    };

    const finish = () => {
      ex.phase = 'done';
      const goal = ex.result.status === 'goal';
      st.step = ex.result.done;
      st.an = ex.frames.length;
      if (goal) {
        st.msg = cfg.texts.arrived; st.alert = cfg.texts.arrived;   // llegada final: alerta (role=alert)
        if (!ctx.m.solved.ruta) ctx.solve('ruta');                  // XP de la Fase 1: una sola vez
        ctx.update('');
        redraw();
        focusSel('#main [data-puzzle="maze"] [data-gp="open"]');
        return;
      }
      const msg = failMsgOf(ex, T);
      st.msg = msg; st.alert = msg;
      if (ex.result.passedGoal) ctx.announce(T.passedGoal);
      ctx.update('');
      redraw();
      focusSel('#main [data-puzzle="maze"] [data-gp="folder"]');
    };

    // Recarga a mitad del paseo (o reduced-motion o «Saltar»): conclusión instantánea, determinista.
    const skip = () => {
      if (ex.phase !== 'playing') return;
      applyAll();
      finish();
    };

    host.onclick = (e) => {
      const b = e.target.closest('[data-gp]');
      if (!b) return;
      const a = b.dataset.gp;
      if (a === 'skip') { if (ex.phase === 'playing') skip(); }
      else if (a === 'open') { el.querySelector('[data-gp="open"]') && ctx.solve(el.dataset.puzzle, b); }
      else if (a === 'folder') {
        // U2: atenúa el banner de error y limpia la alerta mientras reordena; el foco vuelve a la carpeta.
        st.bannerDim = true; st.alert = ''; st.fx = '';
        ctx.sfx.tap();
        ctx.update('La carpeta está lista para reordenar.');
        focusSel('#main [data-puzzle="ruta"] .tl__pool .tcard, #main [data-puzzle="ruta"] .tl__slot.is-filled button, #main [data-puzzle="ruta"] [data-action="routeorder.check"]');
      }
    };

    if (ex.phase !== 'playing') return;          // done/guardado: botones ya atados
    if (ex.cursor > 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return skip();

    // U1: al arrancar un paseo nuevo (cursor 0), estado local del tablero a cero (la niebla se resetea).
    st.pos = cfg.start; st.trail = [cfg.start]; st.step = 0; st.fx = null; st.alert = '';
    st.an = -1; st.bannerDim = false;

    const bounds = boundsOf(ex);
    const tick = () => {
      if (!host.isConnected || ex.phase !== 'playing') return;
      if (ex.cursor >= ex.footprints.length) return finish();
      const idx = ex.cursor;
      const fp = ex.footprints[idx];
      const si = stripIdxOf(bounds, idx);
      if (si !== undefined && si > (st.an ?? -1)) {
        st.an = si; st.step = si;                     // banner, badge e «is-now» avanzan en tiempo real
        const f = ex.frames[si];
        if (f) ctx.announce(fmt(T.announce, { n: f.n, e: f.expectedFrom, a: f.actualFrom, text: f.text }) + (f.mismatch ? T.announceSuffix : ''));
      }
      ex.cursor += 1;
      st.pos = fp.cell; st.trail.push(fp.cell);
      st.fx = fp.fx || '';
      st.alert = fp.fx && FX[fp.fx] ? FX[fp.fx].msg : '';
      st.msg = `Cucho está en ${fp.cell}.`;
      if (fp.cell === cfg.goal && si < bounds.length - 1) ctx.announce(T.passedGoal);
      ctx.sfx.step();
      ctx.save();
      redraw();
      if (ex.cursor >= ex.footprints.length) return finish();
      setTimeout(tick, STEP_MS);
    };
    redraw();
    setTimeout(tick, STEP_MS);
  },

  mountLegacy(ctx, cfg, st, el) {
    const host = el.querySelector('[data-gpath]'), id = el.dataset.puzzle;
    if (!host) return;
    const redraw = (focus) => {
      host.innerHTML = this._inner(ctx, cfg, st, id);
      if (focus) host.querySelector('.gp__board')?.focus({ preventScroll: true });
    };
    const announce = (t) => ctx.announce(t);
    const move = (d) => {
      if (st.step >= cfg.steps.length) return;
      const [x, y] = xy(cfg, st.pos), nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (!inside(cfg, nx, ny)) { st.msg = 'Ahí termina el plano: Cucho no puede salir del archivo.'; ctx.sfx.bump(); ctx.save(); redraw(true); announce(st.msg); return; }
      const to = cellOf(cfg, nx, ny);
      if (cfg.shelves.includes(to)) { st.msg = `Una estantería bloquea el paso hacia ${to}.`; ctx.sfx.bump(); ctx.save(); redraw(true); announce(st.msg); return; }
      st.pos = to; st.trail.push(to); st.moves += 1; st.fx = ''; st.alert = ''; ctx.sfx.step();
      st.msg = `Cucho avanza al ${DIRS[d][2]}: ${to}.`;
      const sp = cfg.specials[to];
      if (sp) {
        const f = FX[sp]; st.fx = sp;
        if (sp === 'charco') { st.trail.pop(); st.trail.pop(); st.pos = st.trail[st.trail.length - 1] || cfg.start; if (!st.trail.length) st.trail = [cfg.start]; }
        else if (sp === 'raton') { st.pos = st.safe; st.trail.push(st.safe); }
        else if (sp === 'viento') { st.pos = cfg.start; st.trail = [cfg.start]; st.step = 0; st.safe = cfg.start; }
        else if (sp === 'escalera') { st.pos = cfg.steps[st.step].to; st.trail.push(st.pos); }
        st.msg = `${f.msg} Ahora está en ${st.pos}.`;
        // Sorpresa pisada bajo la niebla: anuncio urgente (role="alert").
        if (cfg.fog) st.alert = f.msg;
        ctx.sfx[sp === 'escalera' ? 'boost' : 'soft']?.();
      }
      // ¿Terminó el paso actual?
      if (st.pos === cfg.steps[st.step]?.to) {
        st.safe = st.pos; st.step += 1; st.hint = false;
        if (st.step >= cfg.steps.length) { ctx.sfx.key(); st.msg = cfg.texts.arrived; }
        else { ctx.sfx.find?.(); st.msg = `¡Bien! ${st.pos} es una casilla segura. Paso ${st.step + 1}: ${cfg.steps[st.step].text}`; }
      }
      if (cfg.fog && !st.alert) st.msg += ' La niebla se despeja y revela las casillas vecinas.';
      ctx.save(); redraw(true); announce(st.msg);
    };
    host.onclick = (e) => {
      const b = e.target.closest('[data-gp]');
      if (b) {
        const a = b.dataset.gp;
        if (DIRS[a]) move(a);
        else if (a === 'hint') { st.hint = !st.hint; ctx.sfx.tap(); ctx.save(); redraw(); announce(st.hint ? `Pista: este paso termina en ${cfg.steps[st.step].to}.` : 'Pista oculta.'); }
        else if (a === 'open') ctx.solve(id, b);
        return;
      }
      // Tocar una casilla vecina mueve a Cucho hacia ella
      const c = e.target.closest('[data-cell]');
      if (!c) return;
      const [x, y] = xy(cfg, st.pos), [tx, ty] = xy(cfg, c.dataset.cell), dx = tx - x, dy = ty - y;
      if (Math.abs(dx) + Math.abs(dy) !== 1) return;
      move(dx === 1 ? 'e' : dx === -1 ? 'o' : dy === 1 ? 's' : 'n');
    };
    host.onkeydown = (e) => {
      if (!e.target.closest('.gp__board')) return;
      const d = KEY_DIR[e.key]; if (!d) return;
      e.preventDefault(); move(d);
    };
  },
};
