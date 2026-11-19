// Inspección avanzada: escena con 10 objetos ocultos (5 pistas reales + 5 distractores),
// poder de Intuición en dos pulsos, lupa, vista ampliada, ficha con Guardar / Descartar,
// bandeja de 5 ranuras y el "Factor Cucho" contado como viñetas de cómic dentro de la escena.
// cfg: { art (svg o ruta), w, h, label, intuitionDurationMs, intuitionCooldownMs, requiredSlots,
//        cuchoEveryMs, items:[{ id, x, y, relevant, title, desc, cut? }], cuchoGags:[{ title, text, emiReply, img?, alt? }],
//        cuchoHelp, wrong:[...], ok }
// item.cut (opcional) = { src, x, y, w } en % del escenario: recorte del objeto que se superpone
// a la ilustración para que su contorno brille con la Intuición.
import { icon, esc } from '../core/ui.js';

const rt = { cooldownUntil: 0, activeUntil: 0, lastReal: 0, lastPeek: 0, peekReady: false, sniff: '', sniffUntil: 0, raf: 0, comic: null, lens: false, big: false, keys: false };
let dlg = null;

const relevantSaved = (cfg, st) => st.saved.filter((id) => cfg.items.find((i) => i.id === id)?.relevant).length;
const itemState = (st, id) => (st.saved.includes(id) ? 'saved' : st.discarded.includes(id) ? 'discarded' : st.seen.includes(id) ? 'seen' : 'new');
const isRaster = (cfg) => !cfg.art.trim().startsWith('<');
const COMIC_MS = [3800, 4600];   // viñeta de Cucho, barra de Emilia

function ensureDialog() {
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.className = 'sheet inspect-dlg'; dlg.setAttribute('aria-labelledby', 'inspTitle');
  document.body.appendChild(dlg);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); dlg.close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  return dlg;
}

// Viñetas dentro de la escena: primero Cucho, luego la barra de Emilia (o se cierra si es ayuda).
function comicOverlay(ctx, cfg) {
  const c = rt.comic;
  if (!c) return '';
  const balloon = (who, text, cls) => `<span class="balloon ${cls}"><b>${who}</b><span>${text}</span></span>`;
  if (c.kind === 'help') {
    return `<button type="button" class="ipanel" data-action="inspection.next" aria-label="Cucho: ${esc(cfg.cuchoHelp || '')}. Toca para cerrar"><img src="./assets/cast/cucho-asoma.webp" alt="">${balloon('Cucho', cfg.cuchoHelp || '¡Miau! Por aquí huele a pista de verdad.', 'balloon--down')}</button>`;
  }
  const g = cfg.cuchoGags[c.gag % cfg.cuchoGags.length];
  return `<button type="button" class="ipanel" data-action="inspection.next" aria-label="Cucho: ${esc(g.title + ' ' + g.text)}. Toca para seguir"><img src="${g.img || './assets/cast/cucho-asoma.webp'}" alt="">${balloon('Cucho', `${g.title} ${g.text}`, 'balloon--down')}</button>
    <button type="button" class="istrip" data-action="inspection.next" aria-label="Emilia: ${esc(g.emiReply)}. Toca para cerrar"><img src="${ctx.ui.face('emi', 'feliz')}" alt=""><span class="istrip__txt"><b>Emilia</b><span>${g.emiReply}</span>${c.dropped ? `<small>Descarta «${esc(c.dropped)}».</small>` : ''}</span></button>`;
}

function setComicStep(stage, step) {
  if (!stage) return;
  if (step === null) { stage.removeAttribute('data-comic'); stage.querySelectorAll('.ipanel, .istrip').forEach((e) => e.remove()); return; }
  stage.dataset.comic = String(step);
}

function advanceComic(root) {
  const c = rt.comic; if (!c) return;
  c.step += 1;
  const last = c.kind === 'help' ? 1 : 2;
  const stage = root?.querySelector('.insp__stage');
  if (c.step >= last) { rt.comic = null; setComicStep(stage, null); return; }
  c.next = performance.now() + COMIC_MS[c.step];
  setComicStep(stage, c.step);
}

// Pulso doble: destello medio y otro más tenue que se desvanece.
function pulse(root, ids, dur, reduced) {
  // Si el objeto tiene recorte, brilla su contorno; si no, el destello redondo.
  const sel = (id) => { const cut = root.querySelectorAll(`.icut[data-cut="${id}"]`); return cut.length ? cut : root.querySelectorAll(`.ispot[data-arg="${id}"] .ispot__glint`); };
  ids.forEach((id, k) => sel(id).forEach((el) => {
    if (!el.animate) return;
    const isCut = el.classList.contains('icut');
    const frames = isCut || reduced
      ? [{ opacity: 0 }, { opacity: 0.95, offset: 0.14 }, { opacity: 0.12, offset: 0.4 }, { opacity: 0.55, offset: 0.58 }, { opacity: 0 }]
      : [{ transform: 'scale(1)', opacity: 0 }, { transform: 'scale(3.4)', opacity: 1, offset: 0.14 }, { transform: 'scale(2)', opacity: 0.3, offset: 0.4 }, { transform: 'scale(2.8)', opacity: 0.7, offset: 0.58 }, { transform: 'scale(1)', opacity: 0 }];
    el.classList.add('is-pulsing');
    const a = el.animate(frames, { duration: dur, delay: reduced ? 0 : k * 40, easing: 'ease-out' });
    a.onfinish = () => el.classList.remove('is-pulsing');
  }));
}

// El vidrio de la lupa está a (0.091 D, 0.112 D) dentro del dibujo; D = diámetro del vidrio.
function placeLens(stage, lens, cfg, e) {
  const r = stage.getBoundingClientRect(), Z = 2.6;
  const px = e.clientX - r.left, py = e.clientY - r.top;
  if (px < 0 || py < 0 || px > r.width || py > r.height) { lens.hidden = true; return; }
  const touch = e.pointerType !== 'mouse';
  lens.hidden = false;
  const glass = lens.querySelector('.lens__glass'), D = glass.offsetWidth || 150;
  const lift = touch ? D * 0.9 : 0;
  lens.style.transform = `translate(${px - 0.591 * D}px, ${py - 0.612 * D - lift}px)`;
  glass.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
  glass.style.backgroundPosition = `${-(px * Z - D / 2)}px ${-(py * Z - D / 2)}px`;
}

export default {
  init: () => ({ saved: [], discarded: [], seen: [], byCucho: [], gag: 0, tries: 0 }),

  render(ctx, cfg, st, id) {
    const solved = !!ctx.m.solved[id], slots = cfg.requiredSlots || 5;
    const art = isRaster(cfg) ? `<img src="${cfg.art}" alt="${esc(cfg.label)}" width="${cfg.w}" height="${cfg.h}" draggable="false">` : cfg.art;
    const cuts = cfg.items.filter((it) => it.cut).map((it) => `<img class="icut icut--${itemState(st, it.id)}" data-cut="${it.id}" src="${it.cut.src}" alt="" style="left:${it.cut.x}%;top:${it.cut.y}%;width:${it.cut.w}%" draggable="false">`).join('');
    const spots = cfg.items.map((it) => {
      const s = itemState(st, it.id);
      const badge = it.cut ? '' : s === 'saved' ? icon('check') : s === 'discarded' ? icon('x') : '';
      return `<button type="button" class="ispot ispot--${s} ${it.cut ? 'ispot--cut' : ''}" style="--x:${it.x}%;--y:${it.y}%" data-action="inspection.open" data-arg="${it.id}" aria-label="Objeto: ${esc(it.title)}${s === 'saved' ? ', guardado' : s === 'discarded' ? ', descartado' : ''}">${badge || '<span class="ispot__glint"></span>'}</button>`;
    }).join('');
    const tray = Array.from({ length: slots }, (_, i) => {
      const it = cfg.items.find((x) => x.id === st.saved[i]);
      return it ? `<button type="button" class="tslot is-full" data-action="inspection.open" data-arg="${it.id}"><span class="tslot__n">${i + 1}</span><span>${esc(it.title)}</span></button>`
        : `<span class="tslot"><span class="tslot__n">${i + 1}</span><span class="small">Ranura libre</span></span>`;
    }).join('');
    const charges = ctx.g.charges || 0;
    const tools = solved ? '' : `<div class="insp__bar">
        <button type="button" class="intuition" data-action="inspection.intuition" aria-describedby="intuHelp"><span class="intuition__ring" aria-hidden="true"></span>${icon('sparkle')}<span class="intuition__label">Intuición</span></button>
        ${isRaster(cfg) ? `<button type="button" class="itool ${rt.lens ? 'is-on' : ''}" data-action="inspection.lens" aria-pressed="${rt.lens}">${icon('magnifying-glass')}<span>Lupa</span></button>` : ''}
        <button type="button" class="itool" data-action="inspection.big" aria-pressed="${rt.big}">${icon(rt.big ? 'x' : 'corners-out')}<span>${rt.big ? 'Cerrar' : 'Ampliar'}</span></button>
        <p class="small insp__help" id="intuHelp">La Intuición hace brillar dos veces los objetos que aún no decides.${charges ? ` Tienes <strong>${charges}</strong> ${charges === 1 ? 'carga' : 'cargas'} de Cucho para recargarla al instante.` : ''}</p>
      </div>`;
    return `<div class="insp ${solved ? 'is-solved' : ''} ${rt.big ? 'is-big' : ''}">
      <div class="insp__stage ${rt.lens ? 'is-lens' : ''}" style="aspect-ratio:${cfg.w}/${cfg.h};--arw:${cfg.w};--arh:${cfg.h}" ${rt.comic ? `data-comic="${rt.comic.step}"` : ''}>${art}${cuts}${spots}<span class="insp__radar" aria-hidden="true"></span><span class="insp__radar insp__radar--2" aria-hidden="true"></span>
        ${isRaster(cfg) ? `<span class="lens" hidden aria-hidden="true"><span class="lens__glass" style="background-image:url('${cfg.art}')"></span><img class="lens__frame" src="./assets/items/lupa.webp" alt="" draggable="false"></span>` : ''}
        ${solved ? '' : `<button type="button" class="ctoast" data-action="inspection.cucho" hidden aria-label="Cucho dice: ¡Emi, encontré una pista! Toca para ver"><img src="./assets/cast/cucho-asoma.webp" alt="" width="96" height="96"><span class="balloon balloon--left"><b>Cucho</b><span>¡Emi! ¡Encontré una pista!</span></span></button>`}
        ${solved ? '' : comicOverlay(ctx, cfg)}
      </div>
      ${tools}
      <h4 class="tray__title">${icon('book-open-text')} Expediente <span class="count">${st.saved.length}/${slots}</span></h4>
      <div class="tray">${tray}</div>
      ${solved ? ctx.ui.feedback(cfg.ok, true, 'solved-' + id) : `<div class="row">${ctx.ui.btn('Confirmar evidencias', { action: 'inspection.confirm', cls: 'btn btn--primary', icon: 'seal-check', disabled: st.saved.length < slots })}</div>${ctx.ui.feedback(ctx.m.feedback[id], false, 'fb-' + id)}`}
    </div>`;
  },

  mount(ctx, cfg, st, root) {
    if (ctx.m.solved[root.dataset.puzzle]) { rt.big = false; rt.comic = null; return; }
    const now = performance.now();
    if (!rt.lastReal) rt.lastReal = now;
    if (!rt.lastPeek) rt.lastPeek = now;
    cancelAnimationFrame(rt.raf);
    const ring = root.querySelector('.intuition__ring'), btn = root.querySelector('.intuition'), label = root.querySelector('.intuition__label');
    const stage = root.querySelector('.insp__stage'), peek = root.querySelector('.ctoast'), lens = root.querySelector('.lens');
    document.body.classList.toggle('insp-big-open', rt.big);

    // Lupa: con mouse sigue al cursor; con el dedo aparece encima del dedo mientras arrastras.
    if (lens) {
      const show = (e) => { if (rt.lens) placeLens(stage, lens, cfg, e); };
      stage.addEventListener('pointermove', show);
      stage.addEventListener('pointerdown', show);
      stage.addEventListener('pointerleave', () => { lens.hidden = true; });
      stage.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') lens.hidden = true; });
      stage.addEventListener('pointercancel', () => { lens.hidden = true; });
    }
    if (!rt.keys) {
      rt.keys = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && rt.big && !document.querySelector('dialog[open]')) { e.preventDefault(); document.querySelector('[data-action="inspection.big"]')?.click(); }
      });
    }

    const tick = () => {
      if (!root.isConnected) { document.body.classList.remove('insp-big-open'); return; }
      const t = performance.now();
      const cooling = t < rt.cooldownUntil && t >= rt.activeUntil;
      if (cooling) {
        const total = rt.cooldownUntil - rt.activeUntil, left = rt.cooldownUntil - t;
        ring.style.setProperty('--p', String(1 - left / total));
        label.textContent = (ctx.g.charges || 0) > 0 ? `Usar carga (${ctx.g.charges})` : `${Math.ceil(left / 1000)} s`;
      } else { ring.style.setProperty('--p', '1'); label.textContent = t < rt.activeUntil ? '¡Mira!' : 'Intuición'; }
      btn.classList.toggle('is-cooling', cooling);
      btn.setAttribute('aria-label', cooling ? ((ctx.g.charges || 0) > 0 ? 'Intuición en recarga. Usar una carga de Cucho' : `Intuición en recarga, ${Math.ceil((rt.cooldownUntil - t) / 1000)} segundos`) : 'Activar Intuición');
      stage.querySelectorAll('.ispot').forEach((b) => b.classList.toggle('is-sniff', b.dataset.arg === rt.sniff && t < rt.sniffUntil));
      stage.querySelectorAll('.icut').forEach((b) => b.classList.toggle('is-sniff', b.dataset.cut === rt.sniff && t < rt.sniffUntil));
      if (rt.comic && t > rt.comic.next) advanceComic(root);
      if (!rt.peekReady && !rt.comic && t - rt.lastPeek > (cfg.cuchoEveryMs || 45000)) { rt.peekReady = true; ctx.sfx.meow(); }
      if (peek && peek.hidden === rt.peekReady) { peek.hidden = !rt.peekReady; if (rt.peekReady) ctx.announce('Cucho dice: ¡Emi, encontré una pista!'); }
      rt.raf = requestAnimationFrame(tick);
    };
    tick();
  },

  actions: {
    intuition(ctx, a, el, cfg) {
      const t = performance.now();
      if (t < rt.activeUntil) return;
      if (t < rt.cooldownUntil) {
        if (!(ctx.g.charges > 0)) { ctx.announce('La Intuición se está recargando.'); return; }
        ctx.g.charges -= 1; ctx.save(); ctx.announce(`Usaste una carga de Cucho. Quedan ${ctx.g.charges}.`);
      }
      const root = el.closest('[data-puzzle]'), st = ctx.m.p[root.dataset.puzzle];
      const dur = cfg.intuitionDurationMs || 2400;
      const cool = (cfg.intuitionCooldownMs || 14000) / (relevantSaved(cfg, st) >= 4 ? 2 : 1);
      rt.activeUntil = t + dur; rt.cooldownUntil = t + dur + cool;
      ctx.sfx.radar();
      const reduced = ctx.fx.reduced();
      if (!reduced) root.querySelectorAll('.insp__radar').forEach((r, k) => {
        if (!r.animate) return;
        r.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: k ? 0.45 : 0.9 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 1000, delay: k * dur * 0.4, easing: 'cubic-bezier(.23,1,.32,1)' });
      });
      const pending = cfg.items.filter((i) => ['new', 'seen'].includes(itemState(st, i.id))).map((i) => i.id);
      pulse(root, pending, dur, reduced);
      ctx.announce(`Intuición activa: ${pending.length} objetos sin decidir brillan en la escena.`);
    },

    lens(ctx, a, el) {
      rt.lens = !rt.lens;
      const stage = el.closest('[data-puzzle]').querySelector('.insp__stage');
      stage.classList.toggle('is-lens', rt.lens);
      el.classList.toggle('is-on', rt.lens); el.setAttribute('aria-pressed', String(rt.lens));
      if (!rt.lens) stage.querySelector('.lens').hidden = true;
      ctx.sfx.tap(); ctx.announce(rt.lens ? 'Lupa activada: mueve el cursor o arrastra el dedo sobre la escena.' : 'Lupa desactivada.');
    },

    big(ctx) {
      rt.big = !rt.big;
      ctx.sfx.tap();
      ctx.update(rt.big ? 'Escena ampliada. Pulsa Escape o Cerrar para volver.' : 'Escena en tamaño normal.');
      requestAnimationFrame(() => document.querySelector('[data-action="inspection.big"]')?.focus({ preventScroll: true }));
    },

    next(ctx, a, el) { advanceComic(el.closest('[data-puzzle]')); },

    open(ctx, itemId, el, cfg, st, id) {
      const it = cfg.items.find((i) => i.id === itemId); if (!it) return;
      if (!st.seen.includes(itemId)) { st.seen.push(itemId); ctx.save(); }
      const d = ensureDialog(), s = itemState(st, itemId), full = st.saved.length >= (cfg.requiredSlots || 5);
      const zoomImg = it.cut
        ? `<div class="inspect__zoom inspect__zoom--cut"><img src="${it.cut.src}" alt="Detalle: ${esc(it.title)}"></div>`
        : isRaster(cfg) ? `<div class="inspect__zoom" style="background-image:url('${cfg.art}');background-position:${it.x}% ${it.y}%" role="img" aria-label="Detalle: ${esc(it.title)}"></div>` : '';
      const decide = s === 'saved'
        ? `<button type="button" class="btn" data-insp="remove">${icon('arrow-u-up-left')}<span>Quitar del expediente</span></button>`
        : full
          ? `<p class="small">El expediente está lleno. Elige qué prueba reemplazar:</p><div class="stack">${st.saved.map((sid) => { const o = cfg.items.find((x) => x.id === sid); return `<button type="button" class="choice" data-insp="replace" data-arg="${sid}">${icon('arrow-counter-clockwise')}<span>Reemplazar «${esc(o.title)}»</span></button>`; }).join('')}</div>`
          : `<button type="button" class="btn btn--primary" data-insp="save">${icon('book-open-text')}<span>Guardar en el expediente</span></button>`;
      d.innerHTML = `<div class="sheet__in"><header class="sheet__head"><h2 id="inspTitle">${esc(it.title)}</h2><button type="button" class="iconbtn iconbtn--plain" data-insp="close" aria-label="Cerrar">${icon('x')}</button></header>
        <div class="sheet__body">${zoomImg}<p>${esc(it.desc)}</p>${s === 'discarded' ? `<p class="small">${st.byCucho.includes(itemId) ? 'Cucho lo descartó por ti.' : 'Lo marcaste como irrelevante. Puedes cambiar de opinión.'}</p>` : ''}
        <div class="row">${decide}${s !== 'discarded' && s !== 'saved' ? `<button type="button" class="btn" data-insp="discard">${icon('x')}<span>Descartar (irrelevante)</span></button>` : ''}</div></div></div>`;
      d.onclick = (e) => {
        if (e.target === d) { d.close(); return; }
        const b = e.target.closest('[data-insp]'); if (!b) return;
        const act = b.dataset.insp, done = (msg) => { d.close(); delete ctx.m.feedback[id]; ctx.fx.mark('insp-tray'); ctx.update(msg); };
        if (act === 'close') { d.close(); return; }
        st.discarded = st.discarded.filter((x) => x !== itemId);
        if (act === 'save' || act === 'replace') {
          if (act === 'replace') st.saved = st.saved.filter((x) => x !== b.dataset.arg);
          st.saved.push(itemId); ctx.sfx.find();
          if (it.relevant) rt.lastReal = performance.now();
          done(`${it.title} guardado en el expediente.`);
        } else if (act === 'remove') { st.saved = st.saved.filter((x) => x !== itemId); ctx.sfx.tap(); done(`${it.title} quitado del expediente.`); }
        else if (act === 'discard') { st.discarded.push(itemId); ctx.sfx.soft(); done(`${it.title} descartado.`); }
      };
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
      ctx.sfx.tap();
      d.querySelector('[data-insp]:not([data-insp="close"])')?.focus();
    },

    cucho(ctx, a, el, cfg, st) {
      rt.peekReady = false; rt.lastPeek = performance.now();
      const missing = cfg.items.filter((i) => i.relevant && !st.saved.includes(i.id));
      const spare = cfg.items.filter((i) => !i.relevant && !st.discarded.includes(i.id) && !st.saved.includes(i.id));
      const stuck = performance.now() - rt.lastReal > 60000;
      let msg;
      if (missing.length && (stuck || Math.random() < 0.3 || !spare.length)) {
        const target = missing[Math.floor(Math.random() * missing.length)];
        rt.sniff = target.id; rt.sniffUntil = performance.now() + 7000;
        rt.comic = { kind: 'help', step: 0, next: performance.now() + COMIC_MS[0] };
        ctx.sfx.boost();
        msg = 'Cucho señala una pista de verdad: brilla en la escena.';
      } else {
        const g = cfg.cuchoGags[st.gag % cfg.cuchoGags.length];
        rt.comic = { kind: 'gag', gag: st.gag, step: 0, next: performance.now() + COMIC_MS[0] }; st.gag += 1;
        if (spare.length) { const d = spare[Math.floor(Math.random() * spare.length)]; st.discarded.push(d.id); st.byCucho.push(d.id); rt.comic.dropped = d.title; }
        ctx.sfx.meow();
        msg = `Cucho: ${g.title} ${g.text} Emilia: ${g.emiReply}${rt.comic.dropped ? ` Emilia descarta ${rt.comic.dropped}.` : ''}`;
      }
      delete st.event;
      ctx.update(msg);
    },

    confirm(ctx, a, el, cfg, st, id) {
      const wrong = st.saved.filter((sid) => !cfg.items.find((i) => i.id === sid)?.relevant).length;
      if (!wrong) { rt.comic = null; rt.big = false; rt.lens = false; ctx.solve(id, el); return; }
      st.tries += 1;
      const msgs = cfg.wrong || ['Tenemos 5 objetos, pero alguno no tiene relación con lo que ocurrió. Revisemos las descripciones.'];
      ctx.m.feedback[id] = msgs[Math.min(st.tries - 1, msgs.length - 1)] + (st.tries >= 3 ? ` (Hay ${wrong} ${wrong === 1 ? 'objeto que no encaja' : 'objetos que no encajan'}.)` : '');
      ctx.sfx.soft(); ctx.fx.mark('fb-' + id);
      ctx.update(ctx.m.feedback[id]);
    },
  },
};
