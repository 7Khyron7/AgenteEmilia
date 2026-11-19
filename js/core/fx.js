// Micro-interacciones: solo transform y opacity, respetando prefers-reduced-motion.
// Como la vista se vuelve a pintar tras cada acción, los efectos se "marcan"
// antes de pintar y se aplican en afterRender() solo a los elementos nuevos.
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';
const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
export const reduced = () => mq.matches;
const canAnimate = (el) => el && typeof el.animate === 'function';

const pending = new Map();      // clave → tipo de efecto
const bars = new Map();         // clave de barra → último valor pintado

export function mark(key, kind = 'enter') { pending.set(key, kind); }

export function afterRender(root = document) {
  for (const [key, kind] of pending) {
    root.querySelectorAll(`[data-fx="${key}"]`).forEach((el) => {
      if (kind === 'enter') enter(el);
      else if (kind === 'shake') shake(el);
      else if (kind === 'bump') bump(el);
      else if (kind === 'burst') { enter(el); burst(el); }
    });
  }
  pending.clear();
  root.querySelectorAll('[data-bar]').forEach((el) => {
    const key = el.dataset.bar, to = Number(el.dataset.to) || 0;
    const from = bars.has(key) ? bars.get(key) : to;
    bars.set(key, to);
    if (from === to || reduced() || !canAnimate(el)) { el.style.transform = `scaleX(${to})`; return; }
    el.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], { duration: 700, easing: EASE_OUT });
    el.style.transform = `scaleX(${to})`;
  });
}

export function enter(el) {
  if (!canAnimate(el)) return;
  if (reduced()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease' }); return; }
  el.animate([{ opacity: 0, transform: 'translateY(8px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE_OUT });
}

export function shake(el) {
  if (!canAnimate(el) || reduced()) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' }], { duration: 340, easing: 'ease-out' });
}

export function bump(el) {
  if (!canAnimate(el) || reduced()) return;
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, easing: EASE_OUT });
}

// Toast temporal en la parte superior. El texto también se anuncia por la región viva.
export function toast({ title, xp = 0, icon = '' }) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${xp ? `<span class="toast__xp">+${xp} XP</span>` : icon}<span class="toast__text"></span>`;
  el.querySelector('.toast__text').textContent = title;
  host.appendChild(el);
  while (host.children.length > 2) host.firstElementChild.remove();
  if (canAnimate(el)) el.animate(reduced() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(-12px) scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE_OUT });
  setTimeout(() => {
    if (!el.isConnected) return;
    if (!canAnimate(el)) { el.remove(); return; }
    const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: reduced() ? 'none' : 'translateY(-8px)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => el.remove();
  }, 2200);
}

// Chip "+10 XP" que asciende desde el punto donde ocurrió la acción.
export function floatXP(xp, rect) {
  if (!xp || reduced()) return;
  const chip = document.createElement('div');
  chip.className = 'xpfloat';
  chip.textContent = `+${xp} XP`;
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  chip.style.left = x + 'px'; chip.style.top = y + 'px';
  document.body.appendChild(chip);
  const a = chip.animate([
    { opacity: 0, transform: 'translate(-50%, -50%) translateY(6px) scale(0.9)' },
    { opacity: 1, transform: 'translate(-50%, -50%) translateY(-14px) scale(1)', offset: 0.25 },
    { opacity: 0, transform: 'translate(-50%, -50%) translateY(-48px) scale(1)' },
  ], { duration: 1100, easing: EASE_OUT, fill: 'forwards' });
  a.onfinish = () => chip.remove();
}

// La evidencia "vuela" desde la escena hasta el botón del cuaderno.
export function fly(fromRect, target, label) {
  if (!fromRect || !target || reduced()) { if (target) bump(target); return; }
  const to = target.getBoundingClientRect();
  if (!to.width) return;
  const ghost = document.createElement('div');
  ghost.className = 'flyghost';
  ghost.textContent = label;
  document.body.appendChild(ghost);
  const gw = ghost.offsetWidth, gh = ghost.offsetHeight;
  const sx = fromRect.left + fromRect.width / 2 - gw / 2, sy = fromRect.top + fromRect.height / 2 - gh / 2;
  const tx = to.left + to.width / 2 - gw / 2, ty = to.top + to.height / 2 - gh / 2;
  ghost.style.left = sx + 'px'; ghost.style.top = sy + 'px';
  const a = ghost.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${(tx - sx) * 0.5}px, ${(ty - sy) * 0.5 - 40}px) scale(0.85)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${tx - sx}px, ${ty - sy}px) scale(0.3)`, opacity: 0.2 },
  ], { duration: 640, easing: EASE_IO, fill: 'forwards' });
  a.onfinish = () => { ghost.remove(); bump(target); };
}

// Cuenta ascendente para el contador de XP.
export function countUp(el, from, to, format) {
  if (!el) return;
  if (reduced() || from >= to) { el.textContent = format(to); return; }
  const start = performance.now(), dur = 700;
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3);
    el.textContent = format(Math.round(from + (to - from) * e));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Celebración breve: partículas doradas (solo al resolver el caso).
export function burst(el) {
  if (!el || reduced()) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + Math.min(r.height / 2, 120);
  const colors = ['#e2b04f', '#f3d38a', '#2f8c7c', '#c9533b', '#fff4d6'];
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('i');
    p.className = 'spark';
    p.style.left = cx + 'px'; p.style.top = cy + 'px';
    p.style.background = colors[i % colors.length];
    document.body.appendChild(p);
    const ang = (Math.PI * 2 * i) / 26 + Math.random() * 0.3, dist = 80 + Math.random() * 120;
    const a = p.animate([
      { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist + 60}px)) scale(0.6) rotate(${Math.random() * 360}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 400, easing: EASE_OUT, fill: 'forwards' });
    a.onfinish = () => p.remove();
  }
}
