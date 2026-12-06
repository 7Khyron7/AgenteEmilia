// Plano arquitectónico en SVG: el jugador guía a Cucho paso a paso con la brújula
// (o con las flechas del teclado) y abre el compartimento al que cree que debe llegar.
// cfg: { cols:['A','B','C'], rows:[1,2,3], start, goal, walls:['A3|A2',...], instruction, contents, ok }
import { icon, esc } from '../core/ui.js';

const OX = 64, OY = 64, C = 112;
const DIRS = { N: [0, -1, 'norte'], S: [0, 1, 'sur'], E: [1, 0, 'este'], O: [-1, 0, 'oeste'] };
const KEYS = { ArrowUp: 'N', ArrowDown: 'S', ArrowRight: 'E', ArrowLeft: 'O' };

const parse = (cfg, code) => ({ c: cfg.cols.indexOf(code[0]), r: cfg.rows.indexOf(Number(code.slice(1))) });
const code = (cfg, c, r) => cfg.cols[c] + cfg.rows[r];
const center = (cfg, k) => { const { c, r } = parse(cfg, k); return [OX + c * C + C / 2, OY + r * C + C / 2]; };
const blocked = (cfg, a, b) => cfg.walls.includes(`${a}|${b}`) || cfg.walls.includes(`${b}|${a}`);

function wallShape(cfg, w) {
  const [a, b] = w.split('|').map((k) => parse(cfg, k));
  const spines = (x, y, len, vertical) => {
    let s = '', p = 6, i = 0; const cols = ['#c9533b', '#e2b04f', '#2f7d6f', '#5d86a8', '#d98f4e'];
    while (p < len - 10) { const t = 6 + ((i * 7) % 5); s += vertical ? `<rect x="${x + 3}" y="${y + p}" width="10" height="${t}" fill="${cols[i % 5]}"/>` : `<rect x="${x + p}" y="${y + 3}" width="${t}" height="10" fill="${cols[i % 5]}"/>`; p += t + 2; i++; }
    return s;
  };
  if (a.c === b.c) { const y = OY + Math.max(a.r, b.r) * C - 8, x = OX + a.c * C + 8, len = C - 16; return `<g class="maze__shelf"><rect x="${x}" y="${y}" width="${len}" height="16" rx="3" fill="#6b4220"/>${spines(x, y, len, false)}</g>`; }
  const x = OX + Math.max(a.c, b.c) * C - 8, y = OY + a.r * C + 8, len = C - 16;
  return `<g class="maze__shelf"><rect x="${x}" y="${y}" width="16" height="${len}" rx="3" fill="#6b4220"/>${spines(x, y, len, true)}</g>`;
}

function plan(cfg, st, solved) {
  const W = OX + cfg.cols.length * C + 24, H = OY + cfg.rows.length * C + 24;
  const cells = cfg.rows.map((rv, r) => cfg.cols.map((cv, c) => {
    const k = code(cfg, c, r), x = OX + c * C, y = OY + r * C;
    const opened = st.opened.includes(k), goal = solved && k === cfg.goal;
    return `<g class="maze__cell ${opened ? 'is-open' : ''} ${goal ? 'is-goal' : ''}" data-cell="${k}"><rect x="${x + 5}" y="${y + 5}" width="${C - 10}" height="${C - 10}" rx="12"/><text x="${x + 16}" y="${y + 28}" class="maze__code">${k}</text>${opened && !goal ? `<text x="${x + C / 2}" y="${y + C - 18}" text-anchor="middle" class="maze__seen">revisado</text>` : ''}</g>`;
  }).join('')).join('');
  const [sx, sy] = center(cfg, cfg.start);
  const star = `<path class="maze__start" transform="translate(${sx + 30} ${sy - 30}) scale(.55)" d="M0-20l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"/>`;
  const book = solved ? (() => { const [gx, gy] = center(cfg, cfg.goal); return `<image href="./assets/items/notebook.webp" x="${gx + 6}" y="${gy - 30}" width="34" height="54"/>`; })() : '';
  const pts = st.trail.map((k) => center(cfg, k).join(',')).join(' ');
  const [cx, cy] = center(cfg, st.pos);
  return `<svg class="maze__svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plano del archivo de resguardo: cuadrícula de ${cfg.cols.length} columnas (${cfg.cols.join(', ')}) y ${cfg.rows.length} filas (${cfg.rows.join(', ')}). Cucho está en ${st.pos}.">
    <defs><clipPath id="cuchoClip"><rect x="-30" y="-30" width="60" height="60" rx="14"/></clipPath></defs>
    ${cfg.cols.map((cv, c) => `<text x="${OX + c * C + C / 2}" y="${OY - 18}" text-anchor="middle" class="maze__axis">${cv}</text>`).join('')}
    ${cfg.rows.map((rv, r) => `<text x="${OX - 26}" y="${OY + r * C + C / 2 + 8}" text-anchor="middle" class="maze__axis">${rv}</text>`).join('')}
    <g class="maze__north" transform="translate(${W - 28} ${OY - 30})"><path d="M0-14l9 16H-9z"/><text y="22" text-anchor="middle">N</text></g>
    <rect class="maze__frame" x="${OX - 4}" y="${OY - 4}" width="${cfg.cols.length * C + 8}" height="${cfg.rows.length * C + 8}" rx="16"/>
    ${cells}${cfg.walls.map((w) => wallShape(cfg, w)).join('')}${star}${book}
    <polyline class="maze__trail" points="${pts}"/>
    <g class="maze__cucho" style="transform:translate(${cx}px,${cy}px)"><rect x="-33" y="-33" width="66" height="66" rx="16" class="maze__token"/><image href="./assets/cast/cucho-curioso.webp" x="-30" y="-30" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#cuchoClip)"/></g>
  </svg>`;
}

function syncDOM(root, cfg, st, ctx, dir) {
  const g = root.querySelector('.maze__cucho');
  const [x, y] = center(cfg, st.pos);
  if (g) g.style.transform = `translate(${x}px,${y}px)`;
  root.querySelector('.maze__trail')?.setAttribute('points', st.trail.map((k) => center(cfg, k).join(',')).join(' '));
  const label = root.querySelector('.compass__open span');
  if (label) label.textContent = `Abrir ${st.pos}`;
  const status = root.querySelector('.maze__status');
  if (status) status.textContent = `Cucho está en ${st.pos}.`;
}

export default {
  init: (cfg) => ({ pos: cfg.start, trail: [cfg.start], opened: [] }),

  render(ctx, cfg, st, id) {
    const solved = !!ctx.m.solved[id];
    if (solved) return `<div class="maze maze--solved"><div class="maze__plan">${plan(cfg, { ...st, pos: cfg.goal }, true)}</div></div>${ctx.ui.feedback(cfg.ok, true, 'solved-' + id)}`;
    const pad = (d, cls, label, ic) => `<button type="button" class="compass__btn ${cls}" data-action="maze.move" data-arg="${d}" aria-label="Mover al ${label}">${icon(ic)}<span>${label[0].toUpperCase() + label.slice(1)}</span></button>`;
    return `<p class="guide">${cfg.instruction}</p>
      <div class="maze">
        <div class="maze__plan" tabindex="0" role="group" aria-label="Plano del archivo. Usa las flechas del teclado para mover a Cucho y Enter para abrir el compartimento." aria-describedby="mazeStatus">${plan(cfg, st, false)}</div>
        <div class="maze__side">
          <div class="compass" role="group" aria-label="Brújula">
            ${pad('N', 'compass__n', 'norte', 'arrow-up')}${pad('O', 'compass__o', 'oeste', 'arrow-left')}
            <button type="button" class="compass__open" data-action="maze.open">${icon('archive')}<span>Abrir ${st.pos}</span></button>
            ${pad('E', 'compass__e', 'este', 'arrow-right')}${pad('S', 'compass__s', 'sur', 'arrow-down')}
          </div>
          <p class="maze__status" id="mazeStatus" aria-live="polite">Cucho está en ${st.pos}.</p>
          ${ctx.ui.btn('Volver al punto de partida', { action: 'maze.reset', cls: 'btn btn--quiet', icon: 'arrow-u-up-left' })}
        </div>
      </div>
      ${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`;
  },

  mount(ctx, cfg, st, root) {
    const planEl = root.querySelector('.maze__plan[tabindex]');
    if (!planEl) return;
    planEl.addEventListener('keydown', (e) => {
      const d = KEYS[e.key];
      if (d) { e.preventDefault(); this.actions.move(ctx, d, planEl, cfg, st, root.dataset.puzzle); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); root.querySelector('.compass__open')?.click(); }
    });
  },

  actions: {
    move(ctx, d, el, cfg, st, id) {
      if (ctx.m.solved[id]) return;
      const root = el.closest('[data-puzzle]');
      const [dx, dy, name] = DIRS[d];
      const { c, r } = parse(cfg, st.pos);
      const nc = c + dx, nr = r + dy;
      const status = root.querySelector('.maze__status');
      const nudge = () => {
        const g = root.querySelector('.maze__cucho'); const [x, y] = center(cfg, st.pos);
        if (g?.animate && !ctx.fx.reduced()) g.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x + dx * 16}px,${y + dy * 16}px)` }, { transform: `translate(${x}px,${y}px)` }], { duration: 260, easing: ctx.fx.EASE_OUT });
      };
      if (nc < 0 || nr < 0 || nc >= cfg.cols.length || nr >= cfg.rows.length) {
        ctx.sfx.bump(); nudge(); if (status) status.textContent = `Hacia el ${name} está el muro exterior del archivo. Cucho sigue en ${st.pos}.`; return;
      }
      const next = code(cfg, nc, nr);
      if (blocked(cfg, st.pos, next)) {
        ctx.sfx.bump(); nudge(); if (status) status.textContent = `Una estantería bloquea el paso hacia el ${name}. Cucho sigue en ${st.pos}.`; return;
      }
      st.pos = next; st.trail.push(next);
      if (st.trail.length > 40) st.trail = st.trail.slice(-40);
      ctx.sfx.step(); syncDOM(root, cfg, st, ctx, d); ctx.save();
    },
    open(ctx, a, el, cfg, st, id) {
      if (ctx.m.solved[id]) return;
      if (!st.opened.includes(st.pos)) st.opened.push(st.pos);
      if (st.pos === cfg.goal) { ctx.solve(id, el); return; }
      const what = cfg.contents[st.pos] || 'nada';
      ctx.m.feedback[id] = st.pos === cfg.start
        ? `Este es el punto de partida (${cfg.start}). Sigue la instrucción de la orden para encontrar el compartimento.`
        : `Compartimento ${st.pos}: solo hay ${esc(what)}. El cuaderno no está aquí. Vuelve a leer la instrucción de la orden.`;
      ctx.sfx.soft(); ctx.fx.mark('fb-' + id);
      ctx.update(ctx.m.feedback[id]);
    },
    reset(ctx, a, el, cfg, st) {
      st.pos = cfg.start; st.trail = [cfg.start];
      syncDOM(el.closest('[data-puzzle]'), cfg, st, ctx); ctx.sfx.tap(); ctx.save();
    },
  },
};
