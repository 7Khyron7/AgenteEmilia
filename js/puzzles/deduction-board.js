// Tablero de deducción: Sospechoso → Motivo → Evidencias, unidos con hilo rojo.
// En pantallas anchas los hilos se dibujan en SVG entre las tarjetas; en todas
// las pantallas el argumento se arma como una frase conectada.
// cfg: { suspects, motives, maxProofs, guide, check(sel) → {ok,msg} }
import { icon, esc, monogram } from '../core/ui.js';

let ro = null;
const drawn = new Set();

function wires(root, st, animate) {
  const board = root.querySelector('.board');
  const svg = root.querySelector('.board__wires');
  if (!board || !svg) return;
  if (getComputedStyle(svg).display === 'none') { svg.innerHTML = ''; return; }
  const b = board.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
  const pick = (sel) => board.querySelector(sel)?.getBoundingClientRect();
  const who = st.who && pick(`[data-arg="${st.who}"][data-action="board.who"]`);
  const why = st.why && pick(`[data-arg="${st.why}"][data-action="board.why"]`);
  const links = [];
  if (who && why) links.push(['who-why', who, why]);
  if (why) st.proof.forEach((p) => { const r = pick(`[data-arg="${p}"][data-action="board.proof"]`); if (r) links.push(['why-' + p, why, r]); });
  const live = new Set(links.map((l) => l[0]));
  for (const k of [...drawn]) if (!live.has(k)) drawn.delete(k);
  svg.innerHTML = links.map(([k, a, c]) => {
    const x1 = a.right - b.left - 6, y1 = a.top + a.height / 2 - b.top, x2 = c.left - b.left + 6, y2 = c.top + c.height / 2 - b.top;
    const mx = (x1 + x2) / 2;
    const fresh = !drawn.has(k);
    return `<path class="wire ${fresh && animate ? 'is-new' : ''}" data-k="${k}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/><circle class="pin" cx="${x1}" cy="${y1}" r="5"/><circle class="pin" cx="${x2}" cy="${y2}" r="5"/>`;
  }).join('');
  svg.querySelectorAll('.wire.is-new').forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    p.getBoundingClientRect();
    p.style.transition = 'stroke-dashoffset 420ms cubic-bezier(0.23, 1, 0.32, 1)';
    p.style.strokeDashoffset = 0;
  });
  links.forEach((l) => drawn.add(l[0]));
}

export default {
  init: () => ({ who: '', why: '', proof: [] }),

  render(ctx, cfg, st, id) {
    const ev = ctx.mission.evidence;
    if (ctx.m.solved[id]) return ctx.ui.feedback('Deducción respaldada por evidencias. ¡Caso resuelto!', true, 'solved-' + id);
    const sus = cfg.suspects.find((s) => s.id === st.who), mot = cfg.motives.find((m) => m.id === st.why);
    const tints = Object.fromEntries(Object.entries(ctx.mission.witnesses).map(([k, w]) => [k, w.tint]));
    const card = (kind, key, inner, on) => `<button type="button" class="bcard ${on ? 'is-on' : ''}" data-action="board.${kind}" data-arg="${key}" aria-pressed="${on}">${inner}</button>`;
    const slot = (val, empty) => (val ? `<span class="arg__piece is-set">${val}</span>` : `<span class="arg__piece">${empty}</span>`);
    const proofs = st.proof.map((p) => `${ev[p].code} ${ev[p].title}`);
    const L = cfg.labels || { who: '¿Quién lo trasladó?', why: '¿Por qué?', proof: '¿Qué lo demuestra?' };
    const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    const complete = st.who && st.why && st.proof.length === cfg.maxProofs;
    return `<p class="guide">${cfg.guide}</p>
      <div class="board">
        <svg class="board__wires" aria-hidden="true"></svg>
        <div class="board__col"><h4><span class="board__n">1</span>${L.who}</h4>${cfg.suspects.map((s) => card('who', s.id, `${cfg.plain ? '' : monogram(s.name, tints[s.id])}<span><strong>${s.name}</strong><small>${s.role}</small></span>`, st.who === s.id)).join('')}</div>
        <div class="board__col"><h4><span class="board__n">2</span>${L.why}</h4>${cfg.motives.map((m) => card('why', m.id, `<span><strong>${m.text}</strong></span>`, st.why === m.id)).join('')}</div>
        <div class="board__col board__col--proof"><h4><span class="board__n">3</span>${L.proof} <small>${st.proof.length}/${cfg.maxProofs}</small></h4>${Object.keys(ev).map((k) => card('proof', k, `<span><span class="ev__code">${ev[k].code}</span><strong>${ev[k].title}</strong><small>${ev[k].text}</small></span>`, st.proof.includes(k))).join('')}</div>
      </div>
      <div class="arg" data-fx="board-arg" aria-live="polite"><span class="arg__label">${icon('scales')} Tu argumento</span>
        <p>${cfg.sentence ? `${cfg.sentence[0]} ${slot(sus ? esc(low(sus.name)) : '', 'cuándo')} ${cfg.sentence[1]} ${slot(mot ? esc(low(mot.text)) : '', 'qué')}.` : `${slot(sus ? esc(sus.name) : '', 'alguien')} trasladó el cuaderno para ${slot(mot ? esc(low(mot.text)) : '', 'un motivo')}.`} Lo demuestran ${slot(proofs[0] ? esc(proofs[0]) : '', 'una evidencia')} y ${slot(proofs[1] ? esc(proofs[1]) : '', 'otra evidencia')}.</p>
      </div>
      <div class="row">${ctx.ui.btn('Presentar deducción', { action: 'board.check', cls: 'btn btn--primary', icon: 'seal-check', disabled: !complete })}${ctx.ui.btn('Limpiar tablero', { action: 'board.clear', icon: 'arrow-counter-clockwise', disabled: !(st.who || st.why || st.proof.length) })}</div>
      ${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`;
  },

  mount(ctx, cfg, st, root) {
    if (ro) { ro.disconnect(); ro = null; }
    if (!root.querySelector('.board')) return;
    requestAnimationFrame(() => wires(root, st, !ctx.fx.reduced()));
    if ('ResizeObserver' in window) { ro = new ResizeObserver(() => wires(root, st, false)); ro.observe(root.querySelector('.board')); }
  },

  actions: {
    who(ctx, k, el, cfg, st, id) { st.who = st.who === k ? '' : k; delete ctx.m.feedback[id]; ctx.sfx.tap(); ctx.update(); },
    why(ctx, k, el, cfg, st, id) { st.why = st.why === k ? '' : k; delete ctx.m.feedback[id]; ctx.sfx.tap(); ctx.update(); },
    proof(ctx, k, el, cfg, st, id) {
      if (st.proof.includes(k)) st.proof = st.proof.filter((x) => x !== k);
      else if (st.proof.length < cfg.maxProofs) st.proof.push(k);
      else { ctx.m.feedback[id] = `Puedes elegir ${cfg.maxProofs} evidencias. Toca una seleccionada para quitarla.`; ctx.fx.mark('fb-' + id); ctx.sfx.soft(); ctx.update(ctx.m.feedback[id]); return; }
      delete ctx.m.feedback[id]; ctx.sfx.tap(); ctx.update();
    },
    clear(ctx, a, el, cfg, st, id) { st.who = ''; st.why = ''; st.proof = []; delete ctx.m.feedback[id]; ctx.update('Tablero vacío'); },
    check(ctx, a, el, cfg, st, id) {
      const res = cfg.check(st);
      if (res.ok) { ctx.solve(id, el); return; }
      ctx.m.feedback[id] = res.msg; ctx.sfx.soft(); ctx.fx.mark('board-arg', 'shake'); ctx.fx.mark('fb-' + id);
      ctx.update(res.msg);
    },
  },
};
