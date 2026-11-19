// «Cuando la torre cante, escucha el orden» · reloj analógico + secuencia de campanas.
// Etapa 1: poner el reloj en la hora del acertijo (lectura de reloj analógico y suma de tiempo).
// Etapa 2: la torre toca una secuencia; hay que repetirla en orden. Rondas cada vez más largas.
// Sin castigo: un error solo vuelve a tocar la secuencia. Las campanas también se iluminan (no depende del sonido).
// cfg: { riddle, target:{ h, m }, rounds:[[...]], bells:[{ name, color }], texts:{...}, hints, coach }
import { icon } from '../core/ui.js';

const pad = (n) => String(n).padStart(2, '0');
let playing = 0;

function clockSVG(h, m, solved) {
  const mA = m * 6, hA = (h % 12) * 30 + m * 0.5;
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = (i * 6 * Math.PI) / 180, big = i % 5 === 0, r1 = big ? 78 : 83; return `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + 88 * Math.sin(a)}" y2="${100 - 88 * Math.cos(a)}" stroke-width="${big ? 3 : 1}"/>`; }).join('');
  const nums = Array.from({ length: 12 }, (_, i) => { const n = i + 1, a = (n * 30 * Math.PI) / 180; return `<text x="${100 + 64 * Math.sin(a)}" y="${100 - 64 * Math.cos(a) + 7}">${n}</text>`; }).join('');
  return `<svg class="bl__clock ${solved ? 'is-ok' : ''}" viewBox="0 0 200 200" role="img" aria-label="Reloj de la torre: ${h % 12 || 12} y ${m} minutos">
    <circle cx="100" cy="100" r="96" class="bl__rim"/><circle cx="100" cy="100" r="90" class="bl__face"/>
    <g class="bl__ticks">${ticks}</g><g class="bl__nums">${nums}</g>
    <line class="bl__hour" x1="100" y1="100" x2="100" y2="52" transform="rotate(${hA} 100 100)"/>
    <line class="bl__min" x1="100" y1="100" x2="100" y2="24" transform="rotate(${mA} 100 100)"/>
    <circle cx="100" cy="100" r="7" class="bl__pin"/></svg>`;
}

export default {
  init: () => ({ h: 12, m: 0, timeOk: false, round: 0, input: [], heard: false, msg: '', tries: 0 }),

  render(ctx, cfg, st, id) {
    const solved = !!ctx.m.solved[id];
    if (st.timeOk && (st.h !== cfg.target.h || st.m !== cfg.target.m)) { st.h = cfg.target.h; st.m = cfg.target.m; }
    const T = cfg.texts;
    // Etapa 1: la hora
    const clock = `<section class="bl__stage">
      <div class="bl__riddle">${icon('book-open-text')}<p>${cfg.riddle}</p></div>
      <div class="bl__clockwrap">${clockSVG(st.h, st.m, st.timeOk)}
        ${st.timeOk ? '' : `<div class="bl__ctrl">
          <div><span>Aguja de las horas</span><div class="row"><button type="button" class="btn btn--small" data-action="bells.hour" data-arg="-1" aria-label="Retroceder una hora">−1 h</button><button type="button" class="btn btn--small" data-action="bells.hour" data-arg="1" aria-label="Avanzar una hora">+1 h</button></div></div>
          <div><span>Minutero</span><div class="row"><button type="button" class="btn btn--small" data-action="bells.min" data-arg="-5" aria-label="Retroceder cinco minutos">−5 min</button><button type="button" class="btn btn--small" data-action="bells.min" data-arg="5" aria-label="Avanzar cinco minutos">+5 min</button></div></div>
          <button type="button" class="btn btn--primary" data-action="bells.settime">${icon('check')}<span>${T.setTime}</span></button>
        </div>`}
      </div>
      ${st.timeOk ? ctx.ui.feedback(T.timeOk, true, 'bells-time') : st.msg && !st.timeOk ? ctx.ui.feedback(st.msg, false, 'bells-msg') : ''}
    </section>`;
    if (!st.timeOk) return clock;
    // Etapa 2: las campanas
    const seq = cfg.rounds[Math.min(st.round, cfg.rounds.length - 1)];
    const done = solved || st.round >= cfg.rounds.length;
    const bells = cfg.bells.map((b, i) => `<button type="button" class="bl__bell" style="--c:${b.color}" data-action="bells.ring" data-arg="${i}" data-bell="${i}" ${done ? 'disabled' : ''} aria-label="Campana ${b.name}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6c-2 0-3 1.5-3 3v2C19 13 14 21 14 31v11l-5 7h46l-5-7V31c0-10-5-18-15-20V9c0-1.5-1-3-3-3Z"/><circle cx="32" cy="55" r="5"/></svg><span>${b.name}</span></button>`).join('');
    const dots = seq.map((_, i) => `<i class="${i < st.input.length ? 'is-on' : ''}"></i>`).join('');
    return `${clock}<section class="bl__stage">
      <h4 class="bl__h">${icon('sparkle')} ${T.listenTitle}</h4>
      <p class="small">${done ? T.allDone : `Ronda ${st.round + 1} de ${cfg.rounds.length}: ${seq.length} campanadas. ${st.heard ? 'Ahora repítelas en el mismo orden.' : 'Primero escucha (y mira) la secuencia.'}`}</p>
      <div class="bl__bells">${bells}</div>
      ${done ? '' : `<p class="bl__dots" aria-label="${st.input.length} de ${seq.length}">${dots}</p>
      <div class="row"><button type="button" class="btn ${st.heard ? '' : 'btn--gold'}" data-action="bells.play">${icon('speaker-high')}<span>${st.heard ? 'Escuchar otra vez' : 'Escuchar la torre'}</span></button></div>`}
      ${st.msg ? `<div data-fx="bells-say">${ctx.ui.say('cucho', st.msgOk ? 'jugueton' : 'curioso', st.msg)}</div>` : ''}
      ${done && !solved ? `<div class="row"><button type="button" class="btn btn--gold btn--lg" data-action="bells.finish">${icon('key')}<span>${T.open}</span></button></div>` : ''}
      ${solved ? ctx.ui.feedback(cfg.ok, true, 'solved-' + id) : ''}
    </section>`;
  },

  actions: {
    hour(ctx, d, el, cfg, st) { if (st.timeOk) return; st.h = ((st.h - 1 + Number(d) + 12) % 12) + 1; st.msg = ''; ctx.sfx.tick(); ctx.update(`Aguja de las horas en el ${st.h}`); },
    min(ctx, d, el, cfg, st) {
      if (st.timeOk) return;
      st.m = (st.m + Number(d) + 60) % 60; st.msg = ''; ctx.sfx.tick();
      ctx.update(`Minutero en el ${st.m === 0 ? 12 : st.m / 5}: ${st.m} minutos`);
    },
    settime(ctx, a, el, cfg, st) {
      if (st.timeOk) return;
      const { h, m } = cfg.target;
      if (st.h === h && st.m === m) { st.timeOk = true; st.h = h; st.m = m; st.msg = ''; ctx.sfx.bell(0); setTimeout(() => ctx.sfx.bell(0), 500); ctx.update(cfg.texts.timeOk); return; }
      st.tries += 1;
      st.msg = st.m !== m && st.h === h ? cfg.texts.wrongMin : st.m === m && st.h !== h ? cfg.texts.wrongHour : cfg.texts.wrongBoth;
      ctx.sfx.soft(); ctx.update(st.msg);
    },
    play(ctx, a, el, cfg, st) {
      const seq = cfg.rounds[st.round]; if (!seq) return;
      const root = el.closest('[data-puzzle]');
      clearTimeout(playing); st.input = []; st.heard = true; st.msg = ''; st.msgOk = false; ctx.save();
      // Se pinta una sola vez y las campanas se encienden en orden
      ctx.update('La torre canta: escucha y mira el orden.');
      const host = document.querySelector(`[data-puzzle="${root.dataset.puzzle}"]`);
      const step = ctx.fx.reduced() ? 650 : 800;
      seq.forEach((b, i) => {
        playing = setTimeout(() => {
          const btn = host?.querySelector(`[data-bell="${b}"]`);
          ctx.sfx.bell(b);
          if (btn) { btn.classList.add('is-ring'); setTimeout(() => btn.classList.remove('is-ring'), step - 150); }
        }, 400 + i * step);
      });
    },
    ring(ctx, i, el, cfg, st, id) {
      const seq = cfg.rounds[st.round]; if (!seq) return;
      const b = Number(i);
      ctx.sfx.bell(b); el.classList.add('is-ring'); setTimeout(() => el.classList.remove('is-ring'), 350);
      if (!st.heard) { st.msg = cfg.texts.listenFirst; st.msgOk = false; ctx.update(st.msg); return; }
      if (seq[st.input.length] !== b) {
        st.input = []; st.msg = cfg.texts.wrongBell; st.msgOk = false; st.heard = false;
        ctx.update(st.msg); return;
      }
      st.input.push(b);
      if (st.input.length === seq.length) {
        st.round += 1; st.input = []; st.heard = false; st.msgOk = true;
        st.msg = st.round >= cfg.rounds.length ? cfg.texts.allDone : `¡Exacto! Ronda ${st.round} superada. La siguiente tiene una campanada más.`;
        ctx.sfx.find(); ctx.update(st.msg); return;
      }
      ctx.save();
      const host = el.closest('[data-puzzle]');
      host.querySelectorAll('.bl__dots i').forEach((d, k) => d.classList.toggle('is-on', k < st.input.length));
    },
    finish(ctx, a, el, cfg, st, id) { ctx.solve(id, el); },
  },
};
