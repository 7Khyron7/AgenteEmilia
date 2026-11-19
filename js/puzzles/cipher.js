// Descifrador A1Z26 con casillas y campo de texto sincronizados en ambos sentidos.
// Las letras, las casillas y el campo se actualizan en el lugar (sin repintar la
// vista), así no se pierde el foco ni la posición del cursor.
// cfg: { numbers:[...], answer, ok, retry }
import { icon } from '../core/ui.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const clean = (v, n) => v.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z]/g, '').slice(0, n);

function sync(root, st, cfg, { from = '' } = {}) {
  if (!root) return;
  root.querySelectorAll('.slot').forEach((b, i) => {
    const L = st.letters[i] || '';
    b.classList.toggle('is-cursor', i === st.cursor);
    b.classList.toggle('is-filled', !!L);
    b.querySelector('.slot__l').textContent = L || '·';
    b.setAttribute('aria-label', `Casilla ${i + 1}, número ${cfg.numbers[i]}, ${L ? 'letra ' + L : 'vacía'}${i === st.cursor ? ', seleccionada' : ''}`);
  });
  const input = root.querySelector('.cipher__input');
  if (input && from !== 'input') input.value = st.letters.join('');
  const check = root.querySelector('[data-action="cipher.check"]');
  if (check) check.disabled = st.letters.join('').length !== cfg.numbers.length;
}

function pop(root, i, ctx) {
  const el = root?.querySelectorAll('.slot__l')[i];
  if (el && el.animate && !ctx.fx.reduced()) el.animate([{ transform: 'scale(0.6)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 180, easing: ctx.fx.EASE_OUT });
}

export default {
  init: (cfg) => ({ letters: Array(cfg.numbers.length).fill(''), cursor: 0 }),

  render(ctx, cfg, st, id) {
    if (ctx.m.solved[id]) {
      return `<div class="cipher__done" aria-label="Mensaje descifrado: ${cfg.answer}">${cfg.answer.split('').map((L, i) => `<span><small>${cfg.numbers[i]}</small>${L}</span>`).join('')}</div>${ctx.ui.feedback(cfg.ok, true, 'solved-' + id)}`;
    }
    const n = cfg.numbers.length;
    return `<div class="letter"><span class="letter__label">Nota recuperada</span><p class="letter__code">${cfg.numbers.join(' · ')}</p><p class="small">A=1, B=2, C=3… Z=26. Utiliza 26 letras, sin Ñ.</p></div>
      <p class="guide">Toca una casilla, busca la letra con ese número y tócala. El cursor avanza solo. También puedes escribir la palabra.</p>
      <div class="slots" data-fx="cipher-slots">${cfg.numbers.map((num, i) => `<button type="button" class="slot" data-action="cipher.slot" data-arg="${i}"><small>${num}</small><strong class="slot__l">·</strong></button>`).join('')}</div>
      <div class="abc" aria-label="Alfabeto">${ABC.split('').map((c, i) => `<button type="button" class="key" data-action="cipher.letter" data-arg="${c}" aria-label="${c}, número ${i + 1}">${c}<small>${i + 1}</small></button>`).join('')}</div>
      <div class="row">
        ${ctx.ui.btn('Borrar', { action: 'cipher.erase', icon: 'backspace' })}
        ${ctx.ui.btn('Vaciar', { action: 'cipher.reset', icon: 'arrow-counter-clockwise' })}
      </div>
      <label class="label" for="cipherInput">Palabra construida</label>
      <div class="row row--input"><input class="input cipher__input" id="cipherInput" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="${n}" placeholder="${'_'.repeat(n)}" aria-describedby="cipherHelp">
      ${ctx.ui.btn('Comprobar', { action: 'cipher.check', cls: 'btn btn--primary', icon: 'check' })}</div>
      <p class="small" id="cipherHelp">Lo que escribas aparece en las casillas, y lo que elijas en las casillas aparece aquí.</p>
      ${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`;
  },

  mount(ctx, cfg, st, root) {
    if (ctx.m.solved[root.dataset.puzzle]) return;
    sync(root, st, cfg);
    const input = root.querySelector('.cipher__input');
    input.addEventListener('input', () => {
      const v = clean(input.value, cfg.numbers.length);
      const caret = input.selectionStart;
      if (input.value !== v) { input.value = v; try { input.setSelectionRange(Math.min(caret, v.length), Math.min(caret, v.length)); } catch (e) {} }
      st.letters = Array.from({ length: cfg.numbers.length }, (_, i) => v[i] || '');
      st.cursor = Math.min(v.length, cfg.numbers.length - 1);
      sync(root, st, cfg, { from: 'input' });
      ctx.save();
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-action="cipher.check"]')?.click(); } });
  },

  actions: {
    slot(ctx, i, el, cfg, st) {
      st.cursor = Number(i); ctx.sfx.tap();
      sync(el.closest('[data-puzzle]'), st, cfg); ctx.save();
      ctx.announce(`Casilla ${st.cursor + 1}, número ${cfg.numbers[st.cursor]}`);
    },
    letter(ctx, L, el, cfg, st, id) {
      const root = el.closest('[data-puzzle]'), at = st.cursor;
      st.letters[at] = L;
      st.cursor = Math.min(cfg.numbers.length - 1, at + 1);
      delete ctx.m.feedback[id];
      root.querySelector('.fb')?.remove();
      ctx.sfx.key(); sync(root, st, cfg); pop(root, at, ctx); ctx.save();
      ctx.announce(`${L} en la casilla ${at + 1}`);
    },
    erase(ctx, a, el, cfg, st) {
      const root = el.closest('[data-puzzle]');
      if (!st.letters[st.cursor] && st.cursor > 0) st.cursor--;
      st.letters[st.cursor] = '';
      ctx.sfx.tap(); sync(root, st, cfg); ctx.save();
    },
    reset(ctx, a, el, cfg, st, id) {
      st.letters = Array(cfg.numbers.length).fill(''); st.cursor = 0; delete ctx.m.feedback[id];
      sync(el.closest('[data-puzzle]'), st, cfg); ctx.save();
    },
    check(ctx, a, el, cfg, st, id) {
      if (st.letters.join('') === cfg.answer) { ctx.solve(id, el); return; }
      ctx.m.feedback[id] = cfg.retry; ctx.sfx.soft();
      ctx.fx.mark('cipher-slots', 'shake'); ctx.fx.mark('fb-' + id);
      ctx.update(cfg.retry);
    },
  },
};
