// Pregunta de opción única (transferencia de lo aprendido).
// cfg: { question, options:[...], correct, ok, retry }
import { icon } from '../core/ui.js';

export default {
  init: () => ({ pick: null }),

  render(ctx, cfg, st, id) {
    const solved = !!ctx.m.solved[id];
    return `<p>${cfg.question}</p>
      <div class="stack">${cfg.options.map((o, i) => `<button type="button" class="choice ${st.pick === i ? 'is-on' : ''}" data-action="choice.pick" data-arg="${i}" aria-pressed="${st.pick === i}" ${solved ? 'disabled' : ''}>${icon(st.pick === i ? 'check' : 'circle')}<span>${o}</span></button>`).join('')}</div>
      ${solved ? ctx.ui.feedback(cfg.ok, true, 'solved-' + id) : `<div class="row">${ctx.ui.btn('Comprobar', { action: 'choice.check', cls: 'btn btn--primary', icon: 'check', disabled: st.pick === null })}</div>${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`}`;
  },

  actions: {
    pick(ctx, i, el, cfg, st, id) { st.pick = Number(i); delete ctx.m.feedback[id]; ctx.sfx.tap(); ctx.update(); },
    check(ctx, a, el, cfg, st, id) {
      if (st.pick === cfg.correct) { ctx.solve(id, el); return; }
      ctx.m.feedback[id] = cfg.retry; ctx.sfx.soft(); ctx.fx.mark('fb-' + id); ctx.update(cfg.retry);
    },
  },
};
