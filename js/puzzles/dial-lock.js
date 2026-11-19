// Cerradura de engranajes: N ruedas que giran con botones o con las flechas del teclado.
// cfg: { answer: '6193', set?: ['3','1','9','6'], verses?: [{ ev, text }], riddle?, setLabel?, guide, clue, ok, retry, hints, coach }
// Con «set», cada rueda solo ofrece esas cifras. Al probar, las ruedas en su lugar se ponen verdes y quedan fijas.
import { icon } from '../core/ui.js';

const gear = (d, step) => {
  let p = '';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = a + Math.PI / 12; p += `L${50 + 46 * Math.cos(a - 0.12)},${50 + 46 * Math.sin(a - 0.12)} L${50 + 46 * Math.cos(b - 0.06)},${50 + 46 * Math.sin(b - 0.06)} L${50 + 38 * Math.cos(b + 0.1)},${50 + 38 * Math.sin(b + 0.1)} L${50 + 38 * Math.cos(a + Math.PI / 6 - 0.1)},${50 + 38 * Math.sin(a + Math.PI / 6 - 0.1)}`; }
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="dial__gear" style="transform:rotate(${step * 36}deg)"><path d="M${p.slice(1)}Z"/><circle cx="50" cy="50" r="26" class="dial__face"/></g><text x="50" y="62" text-anchor="middle" class="dial__digit">${d}</text></svg>`;
};
const values = (cfg) => cfg.set || '0123456789'.split('');

export default {
  init: (cfg) => ({ digits: cfg.set ? cfg.set.slice(0, cfg.answer.length) : Array(cfg.answer.length).fill('0'), turns: Array(cfg.answer.length).fill(0), fixed: [], tries: 0 }),

  // Partidas guardadas con la cerradura anterior (0-9, respuesta 3196)
  fix(st, cfg, solved) {
    const ok = Array.isArray(st?.digits) && st.digits.length === cfg.answer.length && st.digits.every((d) => values(cfg).includes(String(d)));
    if (ok && Array.isArray(st.turns)) return st;
    const fresh = this.init(cfg);
    if (solved) { fresh.digits = cfg.answer.split(''); fresh.fixed = cfg.answer.split('').map((_, i) => i); }
    return fresh;
  },

  render(ctx, cfg, st, id) {
    const solved = !!ctx.m.solved[id];
    const dials = st.digits.map((d, i) => {
      const locked = solved || st.fixed.includes(i);
      return `<div class="dial ${st.fixed.includes(i) || solved ? 'is-fixed' : ''}" role="group" aria-label="Rueda ${i + 1}">
      ${locked ? '<span class="dial__btn dial__btn--ghost"></span>' : `<button type="button" class="dial__btn" data-action="lock.turn" data-arg="${i}:1" aria-label="Siguiente cifra en la rueda ${i + 1}">${icon('arrow-up')}</button>`}
      <div class="dial__wheel" tabindex="${locked ? -1 : 0}" data-dial="${i}" role="spinbutton" aria-label="Rueda ${i + 1}: ${d}${locked ? ', en su lugar' : ''}" aria-valuetext="${d}">${gear(d, st.turns[i] || 0)}${locked ? `<span class="dial__ok">${icon('check')}</span>` : ''}</div>
      ${locked ? '<span class="dial__btn dial__btn--ghost"></span>' : `<button type="button" class="dial__btn" data-action="lock.turn" data-arg="${i}:-1" aria-label="Cifra anterior en la rueda ${i + 1}">${icon('arrow-down')}</button>`}
    </div>`;
    }).join('');
    const set = cfg.set ? `<p class="lock__set">${cfg.setLabel || 'Cifras disponibles'}: ${cfg.set.map((c) => `<b>${c}</b>`).join('')}</p>` : '';
    const verses = cfg.verses ? `<div class="verses"><p class="verses__title">${icon('book-open-text')} ${cfg.versesTitle || 'Los versos'}</p>${cfg.riddle ? `<blockquote class="verse verse--main">${cfg.riddle}</blockquote>` : ''}<div class="verses__grid">${cfg.verses.filter((v) => !v.ev || ctx.has(v.ev)).map((v) => { const e = v.ev && ctx.mission.evidence[v.ev]; return `<figure class="verse"><figcaption>${e ? `${e.code} · ${e.title}` : ''}</figcaption><p>«${v.text}»</p></figure>`; }).join('')}</div></div>` : '';
    const progress = !solved && st.tries ? `<p class="lock__progress" aria-live="polite">${icon('lightbulb')} ${st.fixed.length} de ${cfg.answer.length} ruedas en su lugar.</p>` : '';
    return `${cfg.guide ? `<p class="guide">${cfg.guide}</p>` : ''}${cfg.clue ? `<div class="letter"><span class="letter__label">${cfg.clue.title}</span><p>${cfg.clue.text}</p></div>` : ''}${verses}
      ${set}<div class="lock ${solved ? 'is-open' : ''}" data-fx="lock">${dials}<span class="lock__shackle" aria-hidden="true">${icon(solved ? 'key' : 'lock-simple')}</span></div>${progress}
      ${solved ? ctx.ui.feedback(cfg.ok, true, 'solved-' + id) : `<div class="row">${ctx.ui.btn('Probar combinación', { action: 'lock.check', cls: 'btn btn--primary', icon: 'key' })}</div>${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`}`;
  },

  mount(ctx, cfg, st, root) {
    root.querySelectorAll('.dial__wheel[tabindex="0"]').forEach((w) => w.addEventListener('keydown', (e) => {
      const i = Number(w.dataset.dial);
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.actions.turn(ctx, `${i}:${e.key === 'ArrowUp' ? 1 : -1}`, w, cfg, st, root.dataset.puzzle); }
    }));
  },

  actions: {
    turn(ctx, arg, el, cfg, st, id) {
      const [i, dir] = arg.split(':').map(Number);
      if (st.fixed.includes(i)) return;
      const vals = values(cfg), k = vals.indexOf(String(st.digits[i]));
      st.digits[i] = vals[(k + dir + vals.length) % vals.length];
      st.turns[i] = (st.turns[i] || 0) + dir;
      const root = el.closest('[data-puzzle]'), wheel = root.querySelector(`[data-dial="${i}"]`);
      wheel.querySelector('.dial__gear').style.transform = `rotate(${st.turns[i] * 36}deg)`;
      wheel.querySelector('.dial__digit').textContent = st.digits[i];
      wheel.setAttribute('aria-valuetext', st.digits[i]); wheel.setAttribute('aria-label', `Rueda ${i + 1}: ${st.digits[i]}`);
      delete ctx.m.feedback[id]; root.querySelector('.fb')?.remove();
      ctx.sfx.key(); ctx.save();
    },
    check(ctx, a, el, cfg, st, id) {
      st.tries += 1;
      if (cfg.set) cfg.answer.split('').forEach((c, i) => { if (String(st.digits[i]) === c && !st.fixed.includes(i)) st.fixed.push(i); });
      if (st.digits.join('') === cfg.answer) { ctx.solve(id, el); return; }
      const n = st.fixed.length;
      const msg = cfg.set ? (n ? `${n === 1 ? 'Una rueda quedó' : `${n} ruedas quedaron`} en su lugar y se pusieron verdes. ${cfg.retry}` : cfg.retry) : cfg.retry;
      ctx.m.feedback[id] = msg; ctx.sfx.bump(); ctx.fx.mark('lock', 'shake'); ctx.fx.mark('fb-' + id);
      ctx.update(msg);
    },
  },
};
