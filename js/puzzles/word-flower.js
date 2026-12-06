// «La flor de la verdad» · variante amable del ahorcado para cerrar una deducción.
// Cada letra correcta hace crecer la flor; una incorrecta inclina un pétalo. Si se inclinan todos,
// Cucho la riega y revela una letra (no hay derrota). Las pruebas del cuaderno también revelan letras.
// Después de la palabra vienen preguntas cortas (quién, ¿fue un robo?, qué pruebas lo demuestran).
// cfg: { question, word, petals, aids:[{ ev | seen, label, text }], stages:[img…], art:{ petal, droop, can },
//        checks:[{ id, q, opts:[…], correct }|{ id, q, proofs:[ids], need:[ids], wrong }], texts:{…}, hints, coach }
import { icon, esc } from '../core/ui.js';

const base = (ch) => ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const KEYS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');

export default {
  init: () => ({ guessed: [], wrong: 0, used: [], waterings: 0, check: 0, picks: {}, proofs: [], msg: '', fx: '' }),

  // Partidas del tablero de deducción anterior o ya resueltas
  fix(st, cfg, solved) {
    if (Array.isArray(st?.guessed)) return st;
    const fresh = this.init();
    if (solved) { fresh.guessed = [...new Set(cfg.word.split('').map(base))]; fresh.check = cfg.checks.length; fresh.proofs2 = cfg.checks.find((c) => c.need)?.need || []; }
    return fresh;
  },

  render(ctx, cfg, st, id) {
    const word = cfg.word.split(''), uniq = [...new Set(word.map(base))];
    const found = uniq.filter((l) => st.guessed.includes(l)).length, complete = found === uniq.length;
    const stage = complete ? cfg.stages.length - 1 : Math.min(cfg.stages.length - 2, Math.floor((found / uniq.length) * (cfg.stages.length - 1)));
    const solved = !!ctx.m.solved[id];
    const slots = word.map((ch) => `<span class="wf__slot ${st.guessed.includes(base(ch)) ? 'is-on' : ''}">${st.guessed.includes(base(ch)) ? ch : ''}</span>`).join('');
    const petals = Array.from({ length: cfg.petals }, (_, i) => `<img src="${i < st.wrong ? cfg.art.droop : cfg.art.petal}" alt="" class="wf__petal ${i < st.wrong ? 'is-droop' : ''}">`).join('');
    const flower = `<div class="wf__flower"><img class="wf__stage ${st.fx === 'grow' ? 'is-grow' : ''}" src="${cfg.stages[stage]}" alt="Flor ${['en botón', 'abriéndose', 'a medio abrir', 'casi abierta', 'completamente abierta'][stage] || ''}">${st.fx === 'water' ? `<img class="wf__can" src="${cfg.art.can}" alt="">` : ''}</div>`;
    let body;
    if (!complete) {
      const keys = KEYS.map((k) => { const used = st.guessed.includes(k) || st.used.includes(k); return `<button type="button" class="wf__key ${st.guessed.includes(k) ? 'is-ok' : st.used.includes(k) ? 'is-no' : ''}" data-action="flower.letter" data-arg="${k}" ${used ? 'disabled' : ''} aria-label="Letra ${k}${used ? ', ya usada' : ''}">${k}</button>`; }).join('');
      const aids = cfg.aids.filter((a) => (a.ev ? ctx.has(a.ev) : ctx.m.seen.includes(a.seen))).map((a) => {
        const usedAid = st.proofs.includes(a.id);
        return `<button type="button" class="chip ${usedAid ? 'is-on' : ''}" data-action="flower.aid" data-arg="${a.id}" ${usedAid ? 'disabled' : ''}>${icon(usedAid ? 'check' : 'magnifying-glass')}<span>${a.label}</span></button>`;
      }).join('');
      body = `<p class="wf__petals" aria-label="Pétalos inclinados: ${st.wrong} de ${cfg.petals}">${petals}</p>
        <div class="wf__keys" role="group" aria-label="Teclado de letras">${keys}</div>
        ${aids ? `<div class="wf__aids"><p class="small">${icon('book-open-text')} ${cfg.texts.aids}</p><div class="chips">${aids}</div></div>` : ''}`;
    } else {
      body = this.checks(ctx, cfg, st, solved);
    }
    const top = `<div class="wf__top">${flower}<div class="wf__main"><p class="wf__q">${cfg.question}</p><div class="wf__word" aria-label="Palabra: ${word.map((ch) => (st.guessed.includes(base(ch)) ? ch : 'espacio')).join(', ')}">${slots}</div>
      ${st.msg ? `<div data-fx="flower-msg">${ctx.ui.say(st.msgWho || 'cucho', st.msgMood || 'curioso', st.msg)}</div>` : ''}</div></div>`;
    const chips = this.chips(ctx, cfg, st, solved);
    if (!complete) return `<div class="wf">${top}${chips}${body}</div>`;
    // Palabra completa: flor compacta a la izquierda, chips fijados + preguntas a la derecha.
    return `<div class="wf"><div class="wf__grid"><div class="wf__colA">${top}</div><div class="wf__colB">${chips}${body}</div></div></div>`;
  },

  // Chips con las respuestas ya confirmadas: se mantienen visibles siempre,
  // aunque se abran más preguntas (ninguna respuesta dada desaparece).
  chips(ctx, cfg, st, solved) {
    const items = cfg.checks.map((c, i) => {
      if (!(i < st.check || solved)) return '';
      if (c.proofs) {
        const codes = (st.proofs2 || []).map((ev) => ctx.mission.evidence[ev]?.code).filter(Boolean).map(esc);
        return codes.length ? `<span class="wf__chip is-ok" role="listitem">${icon('check')}<span>${codes.join(' + ')}</span></span>` : '';
      }
      return `<span class="wf__chip is-ok" role="listitem">${icon('check')}<span>${esc(c.opts[c.correct])}</span></span>`;
    }).filter(Boolean).join('');
    return items ? `<div class="wf__chips" role="list" aria-label="Respuestas confirmadas">${items}</div>` : '';
  },

  // Preguntas después de completar la palabra
  checks(ctx, cfg, st, solved) {
    return cfg.checks.map((c, i) => {
      if (i > st.check) return '';
      const done = i < st.check || solved;
      if (c.proofs) {
        const opts = c.proofs.filter(ctx.has).map((ev) => { const e = ctx.mission.evidence[ev], on = st.proofs2?.includes(ev); return `<button type="button" class="choice ${on ? 'is-on' : ''}" data-action="flower.proof" data-arg="${ev}" aria-pressed="${!!on}" ${done ? 'disabled' : ''}>${icon(on ? 'check' : 'circle')}<span><strong>${e.code}</strong> · ${e.title}</span></button>`; }).join('');
        return `<section class="wf__check ${done ? 'is-done' : ''}"><h4>${c.q}</h4><div class="stack">${opts}</div>${done ? ctx.ui.feedback(c.ok, true) : `<button type="button" class="btn btn--primary" data-action="flower.confirm" ${(st.proofs2 || []).length === c.need.length ? '' : 'disabled'}>${icon('scales')}<span>Presentar estas pruebas</span></button>`}${!done && st.picks[c.id] === 'x' ? ctx.ui.feedback(c.wrong, false) : ''}</section>`;
      }
      const pick = st.picks[c.id];
      return `<section class="wf__check ${done ? 'is-done' : ''}"><h4>${c.q}</h4><div class="stack">${c.opts.map((o, j) => `<button type="button" class="choice ${pick === j ? 'is-on' : ''}" data-action="flower.answer" data-arg="${i}:${j}" ${done ? 'disabled' : ''}>${icon(pick === j ? (j === c.correct ? 'check' : 'x') : 'circle')}<span>${o}</span></button>`).join('')}</div>${pick !== undefined ? ctx.ui.feedback(pick === c.correct ? c.ok : c.retry, pick === c.correct) : ''}</section>`;
    }).join('');
  },

  actions: {
    letter(ctx, k, el, cfg, st) {
      if (st.guessed.includes(k) || st.used.includes(k)) return;
      const inWord = cfg.word.split('').some((ch) => base(ch) === k);
      st.fx = ''; st.msgWho = 'cucho';
      if (inWord) {
        st.guessed.push(k); st.fx = 'grow'; ctx.sfx.find();
        const left = [...new Set(cfg.word.split('').map(base))].filter((l) => !st.guessed.includes(l)).length;
        st.msg = left ? `¡La ${k} está! La flor crece un poco. ${left === 1 ? 'Falta solo una letra.' : `Faltan ${left} letras distintas.`}` : cfg.texts.complete;
        st.msgMood = 'jugueton';
        if (!left) { st.msgWho = 'emi'; st.msgMood = 'feliz'; ctx.sfx.solve(); }
      } else {
        st.used.push(k); st.wrong += 1; ctx.sfx.soft(); st.msgMood = 'curioso';
        st.msg = `La ${k} no está. Un pétalo se inclina, pero la flor sigue bien.`;
        if (st.wrong >= cfg.petals) {
          // Cucho riega la flor: los pétalos se enderezan y aparece una letra
          const hidden = [...new Set(cfg.word.split('').map(base))].filter((l) => !st.guessed.includes(l));
          const gift = hidden[Math.floor(Math.random() * hidden.length)];
          st.guessed.push(gift); st.wrong = 0; st.waterings += 1; st.fx = 'water'; st.msgMood = 'jugueton';
          st.msg = `¡Miau! Riego la flor para que se recupere… ¡y apareció la ${gift}! No hay forma de perder: seguimos.`;
        }
      }
      ctx.update(st.msg);
    },
    aid(ctx, aidId, el, cfg, st) {
      const a = cfg.aids.find((x) => x.id === aidId); if (!a || st.proofs.includes(aidId)) return;
      st.proofs.push(aidId);
      const hidden = [...new Set(cfg.word.split('').map(base))].filter((l) => !st.guessed.includes(l));
      const pref = (a.reveals || '').split('').find((l) => hidden.includes(l)) || hidden[0];
      if (pref) st.guessed.push(pref);
      st.fx = 'grow'; st.msgWho = 'emi'; st.msgMood = 'determinada';
      st.msg = `${a.text}${pref ? ` Eso revela la ${pref}.` : ''}`;
      if (!hidden.filter((l) => l !== pref).length) { st.msg += ' ' + cfg.texts.complete; ctx.sfx.solve(); } else ctx.sfx.find();
      ctx.update(st.msg);
    },
    answer(ctx, arg, el, cfg, st) {
      const [i, j] = arg.split(':').map(Number), c = cfg.checks[i];
      if (i !== st.check) return;
      st.picks[c.id] = j;
      if (j === c.correct) { st.check += 1; ctx.sfx.solve(); } else ctx.sfx.soft();
      ctx.update(j === c.correct ? c.ok : c.retry);
    },
    proof(ctx, ev, el, cfg, st) {
      const c = cfg.checks[st.check]; if (!c?.proofs) return;
      st.proofs2 = st.proofs2 || [];
      st.proofs2 = st.proofs2.includes(ev) ? st.proofs2.filter((x) => x !== ev) : st.proofs2.length >= c.need.length ? [...st.proofs2.slice(1), ev] : [...st.proofs2, ev];
      delete st.picks[c.id]; ctx.sfx.tap(); ctx.update();
    },
    confirm(ctx, arg, el, cfg, st, id) {
      const c = cfg.checks[st.check]; if (!c?.proofs) return;
      const ok = c.need.every((x) => st.proofs2.includes(x));
      if (!ok) { st.picks[c.id] = 'x'; ctx.sfx.soft(); ctx.update(c.wrong); return; }
      st.check += 1; ctx.solve(id, el);
    },
  },
};
