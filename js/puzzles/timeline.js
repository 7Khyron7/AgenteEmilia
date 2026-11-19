// Línea de tiempo: el jugador coloca los hechos en orden cronológico.
// cfg: { items:[{id,time,label}], answer:[ids], guide, ok, retry }
import { icon } from '../core/ui.js';

export default {
  init: () => ({ order: [] }),

  render(ctx, cfg, st, id) {
    const byId = Object.fromEntries(cfg.items.map((i) => [i.id, i]));
    if (ctx.m.solved[id]) {
      return `<ol class="tl tl--done">${cfg.answer.map((k, i) => `<li class="tl__slot is-filled"><span class="tl__n">${i + 1}</span><span class="tl__time">${byId[k].time}</span><span>${byId[k].label}</span></li>`).join('')}</ol>${ctx.ui.feedback(cfg.ok, true, 'solved-' + id)}`;
    }
    const n = cfg.items.length;
    const slots = Array.from({ length: n }, (_, i) => {
      const k = st.order[i];
      if (!k) return `<li class="tl__slot"><span class="tl__n">${i + 1}</span><span class="tl__empty">${i === st.order.length ? 'Toca el siguiente hecho' : ''}</span></li>`;
      const it = byId[k];
      return `<li class="tl__slot is-filled" data-fx="tl-${k}"><button type="button" data-action="timeline.remove" data-arg="${k}" aria-label="Quitar ${it.label}, ${it.time}, de la posición ${i + 1}"><span class="tl__n">${i + 1}</span><span class="tl__time">${it.time}</span><span>${it.label}</span>${icon('x', 'tl__x')}</button></li>`;
    }).join('');
    const pool = cfg.items.filter((i) => !st.order.includes(i.id));
    return `<p class="guide">${cfg.guide}</p>
      <ol class="tl" data-fx="tl-track" aria-label="Línea de tiempo, ${st.order.length} de ${n} hechos colocados">${slots}</ol>
      ${pool.length ? `<div class="tl__pool">${pool.map((i) => `<button type="button" class="tcard" data-action="timeline.add" data-arg="${i.id}"><span class="tl__time">${i.time}</span><span>${i.label}</span>${icon('plus', 'ic--trail')}</button>`).join('')}</div>` : ''}
      <div class="row">
        ${ctx.ui.btn('Comprobar cronología', { action: 'timeline.check', cls: 'btn btn--primary', icon: 'check', disabled: st.order.length !== n })}
        ${ctx.ui.btn('Reiniciar', { action: 'timeline.clear', icon: 'arrow-counter-clockwise', disabled: !st.order.length })}
      </div>
      ${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`;
  },

  actions: {
    add(ctx, k, el, cfg, st, id) {
      if (st.order.includes(k) || st.order.length >= cfg.items.length) return;
      st.order.push(k); delete ctx.m.feedback[id];
      ctx.fx.mark('tl-' + k); ctx.sfx.tap();
      const it = cfg.items.find((i) => i.id === k);
      ctx.update(`${it.label} en la posición ${st.order.length}`);
    },
    remove(ctx, k, el, cfg, st, id) {
      st.order = st.order.filter((x) => x !== k); delete ctx.m.feedback[id];
      ctx.sfx.tap(); ctx.update('Hecho quitado de la línea de tiempo');
    },
    clear(ctx, a, el, cfg, st, id) { st.order = []; delete ctx.m.feedback[id]; ctx.update('Línea de tiempo vacía'); },
    check(ctx, a, el, cfg, st, id) {
      if (st.order.join(',') === cfg.answer.join(',')) { ctx.solve(id, el); return; }
      ctx.m.feedback[id] = cfg.retry; ctx.sfx.soft(); ctx.fx.mark('tl-track', 'shake'); ctx.fx.mark('fb-' + id);
      ctx.update(cfg.retry);
    },
  },
};
