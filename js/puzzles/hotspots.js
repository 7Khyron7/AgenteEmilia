// Escena explorable con zonas interactivas (hotspots).
// cfg: { art (svg o <img>), w, h, label, spots:[{ id, x, y (en %), label, evidence?, who, mood, say, analyze? }] }
// analyze: { q, opts:[…], correct, ok, retry } → pregunta corta para analizar la pista después de encontrarla.
import { icon, esc } from '../core/ui.js';

const isDone = (ctx, s) => (s.evidence ? ctx.has(s.evidence) : ctx.m.seen.includes(s.id));

export default {
  init: () => ({ an: {}, pick: {} }),

  render(ctx, cfg, st = {}) {
    const m = ctx.m;
    st.an = st.an || {}; st.pick = st.pick || {};
    const clues = cfg.spots.filter((s) => s.evidence), looks = cfg.spots.filter((s) => !s.evidence);
    const foundN = clues.filter((s) => ctx.has(s.evidence)).length, seenN = looks.filter((s) => m.seen.includes(s.id)).length;
    const art = cfg.art.trim().startsWith('<') ? cfg.art : `<img src="${cfg.art}" alt="${esc(cfg.label)}" width="${cfg.w}" height="${cfg.h}">`;
    const spot = (s) => {
      const done = isDone(ctx, s);
      // Con recorte: el objeto brilla (sin círculo). La zona tocable cubre el objeto completo.
      if (s.cut) {
        const c = s.cut;
        return `<button type="button" class="spot spot--cut ${done ? 'is-done' : ''} ${m.lastSpot === s.id ? 'is-last' : ''}" style="--x:${c.x + c.w / 2}%;--y:${c.y + c.h / 2}%;--sw:${c.w}%;--sh:${c.h}%" data-action="hotspots.tap" data-arg="${s.id}" aria-label="${esc(s.label)}${done ? ', ya revisado' : ''}"></button>`;
      }
      return `<button type="button" class="spot ${done ? 'is-done' : ''} ${s.evidence ? '' : 'spot--look'} ${m.lastSpot === s.id ? 'is-last' : ''}" style="--x:${s.x}%;--y:${s.y}%" data-action="hotspots.tap" data-arg="${s.id}" aria-label="${esc(s.label)}${done ? ', ya revisado' : ''}"><span class="spot__ring" aria-hidden="true"></span>${icon(done ? 'check' : s.evidence ? 'magnifying-glass' : 'eye', 'spot__ic')}</button>`;
    };
    const cuts = cfg.spots.filter((s) => s.cut).map((s, i) => `<img class="icut hcut ${isDone(ctx, s) ? 'icut--saved' : ''}" data-cut="${s.id}" src="${s.cut.src}" alt="" style="left:${s.cut.x}%;top:${s.cut.y}%;width:${s.cut.w}%;--d:${(i * 0.9).toFixed(1)}s" draggable="false">`).join('');
    const last = cfg.spots.find((s) => s.id === m.lastSpot);
    // Pista encontrada que aún no se analiza: primero la última tocada, después las demás.
    const pending = cfg.spots.filter((s) => s.analyze && s.evidence && ctx.has(s.evidence) && !st.an[s.id]);
    const ask = pending.find((s) => s.id === m.lastSpot) || pending[0];
    const anN = cfg.spots.filter((s) => s.analyze && st.an[s.id]).length, anT = cfg.spots.filter((s) => s.analyze).length;
    return `<div class="explore">
      <div class="explore__stage" style="aspect-ratio:${cfg.w}/${cfg.h}">${art}${cuts}${cfg.spots.map(spot).join('')}</div>
      <div class="explore__meta"><span>${icon('magnifying-glass')} Pistas <strong>${foundN}/${clues.length}</strong></span><span>${icon('eye')} Observaciones <strong>${seenN}/${looks.length}</strong></span>${anT ? `<span>${icon('lightbulb')} Analizadas <strong>${anN}/${anT}</strong></span>` : ''}</div>
      ${last && !(ask && ask.id === last.id) ? `<div data-fx="spot-${last.id}">${ctx.ui.say(last.who, last.mood, last.say)}</div>` : ''}
      ${st.okShown && st.an[st.okShown] && m.lastSpot === st.okShown ? ctx.ui.feedback(cfg.spots.find((x) => x.id === st.okShown).analyze.ok, true, 'spot-ok') : ''}
      ${ask ? this.analysis(ctx, ask, st) : ''}
      <details class="explore__list"><summary>Lista de objetos de la escena</summary><div class="explore__items">${cfg.spots.map((s) => `<button type="button" class="choice ${isDone(ctx, s) ? 'is-done' : ''}" data-action="hotspots.tap" data-arg="${s.id}">${icon(isDone(ctx, s) ? 'check' : 'circle')}<span>${esc(s.label)}</span></button>`).join('')}</div></details>
    </div>`;
  },

  // Tarjeta de análisis: qué nos dice la pista (sin castigo: se puede volver a intentar).
  analysis(ctx, s, st) {
    const a = s.analyze, ev = ctx.mission.evidence[s.evidence], pick = st.pick[s.id];
    return `<section class="analyze" data-fx="spot-${s.id}">${ctx.ui.say(s.who, s.mood, s.say)}
      <div class="analyze__card"><p class="analyze__tag">${icon('lightbulb')} Analiza la pista · ${ev.code}</p><h4>${a.q}</h4>
      <div class="stack">${a.opts.map((o, j) => `<button type="button" class="choice ${pick === j ? 'is-on' : ''}" data-action="hotspots.analyze" data-arg="${s.id}:${j}">${icon(pick === j ? 'x' : 'circle')}<span>${o}</span></button>`).join('')}</div>
      ${pick !== undefined ? ctx.ui.feedback(a.retry, false) : ''}</div></section>`;
  },

  actions: {
    analyze(ctx, arg, el, cfg, st) {
      const [id, j] = arg.split(':'), s = cfg.spots.find((x) => x.id === id);
      if (!s?.analyze) return;
      st.an = st.an || {}; st.pick = st.pick || {};
      if (Number(j) === s.analyze.correct) {
        st.an[id] = true; st.okShown = id; delete st.pick[id]; ctx.sfx.solve();
        ctx.fx.toast({ title: `Pista analizada: ${ctx.mission.evidence[s.evidence].code}`, icon: ctx.ui.icon('lightbulb') });
        ctx.update(s.analyze.ok);
      } else { st.pick[id] = Number(j); ctx.sfx.soft(); ctx.update(s.analyze.retry); }
    },
    tap(ctx, id, el, cfg) {
      const s = cfg.spots.find((x) => x.id === id);
      if (!s) return;
      ctx.m.lastSpot = id;
      ctx.fx.mark('spot-' + id);
      if (s.evidence && !ctx.has(s.evidence)) { ctx.find(s.evidence, el); return; }
      if (!s.evidence && !ctx.m.seen.includes(id)) ctx.m.seen.push(id);
      ctx.sfx.tap();
      ctx.update(s.say);
    },
  },
};
