// Helpers de plantilla compartidos por el motor y los retos.
import { icon } from './icons.js';
export { icon };

export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Elenco global: las expresiones salen de la ficha oficial de personajes.
export const CAST = {
  emi: { name: 'Emilia Miranda', role: 'Investigadora', def: 'curiosa', moods: { curiosa: './assets/cast/emi-curiosa.webp', determinada: './assets/cast/emi-determinada.webp', feliz: './assets/cast/emi-feliz.webp' } },
  cucho: { name: 'Cucho', role: 'Asistente felino', def: 'curioso', moods: { curioso: './assets/cast/cucho-curioso.webp', jugueton: './assets/cast/cucho-jugueton.webp', dormilon: './assets/cast/cucho-dormilon.webp' } },
  julian: { name: 'Julián Vargas', role: 'Coleccionista rival', def: 'confiado', moods: { confiado: './assets/cast/julian-confiado.webp', apurado: './assets/cast/julian-apurado.webp', sorprendido: './assets/cast/julian-sorprendido.webp', avergonzado: './assets/cast/julian-avergonzado.webp' } },
  ines: { name: 'Inés', role: 'Restauradora', def: 'preocupada', moods: { preocupada: './assets/cast/ines-preocupada.webp' } },
  cristian: { name: 'Cristian Miranda', role: 'Papá de Emilia', def: 'orgulloso', moods: { orgulloso: './assets/cast/cristian-orgulloso.webp', curioso: './assets/cast/cristian-curioso.webp', risa: './assets/cast/cristian-risa.webp', preocupado: './assets/cast/cristian-preocupado.webp' } },
  cesar: { name: 'César Vargas', role: 'Papá de Julián', def: 'serio', moods: { serio: './assets/cast/cesar-serio.webp', impaciente: './assets/cast/cesar-impaciente.webp', sorprendido: './assets/cast/cesar-sorprendido.webp', orgulloso: './assets/cast/cesar-orgulloso.webp' } },
};
export const face = (who, mood) => { const c = CAST[who] || CAST.emi; return c.moods[mood] || c.moods[c.def]; };

export function say(who, mood, text, extra = '') {
  const c = CAST[who] || CAST.emi;
  return `<div class="say say--${who}" ${extra}><img class="say__face" src="${face(who, mood)}" alt="" width="64" height="72" decoding="async"><div class="say__bubble"><span class="say__name">${c.name}</span><p>${text}</p></div></div>`;
}

// Botón con acción delegada. opts: { action, arg, cls, icon, trail, disabled, attrs }
export function btn(label, opts = {}) {
  const { action, arg, cls = 'btn', icon: ic, trail, disabled, attrs = '' } = opts;
  return `<button type="button" class="${cls}" ${action ? `data-action="${action}"` : ''} ${arg != null ? `data-arg="${esc(arg)}"` : ''} ${disabled ? 'disabled' : ''} ${attrs}>${ic ? icon(ic) : ''}<span>${label}</span>${trail ? icon(trail, 'ic--trail') : ''}</button>`;
}

// Ilustración de escena: respeta la proporción real y no amplía más de 2x la
// resolución nativa. Al tocarla se abre en grande.
export function sceneArt(art, caption) {
  if (!art) return '';
  const wide = art.w >= 900 ? 'art--wide' : '';
  return `<figure class="art ${wide}" style="--w:${art.w};--h:${art.h}"><button type="button" class="art__btn" data-action="zoom" data-arg="${art.src}" data-caption="${esc(caption)}" data-alt="${esc(art.alt)}" data-w="${art.w}" aria-label="Ampliar ilustración: ${esc(caption)}"><img src="${art.src}" width="${art.w}" height="${art.h}" alt="${esc(art.alt)}" decoding="async"${art.pos ? ` style="object-position:${art.pos}"` : ''}>${icon('corners-out', 'art__zoom')}</button>${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
}

export function feedback(text, good = false, fxKey = '') {
  if (!text) return '';
  return `<div class="fb ${good ? 'fb--good' : ''}" role="status" ${fxKey ? `data-fx="${fxKey}"` : ''}>${icon(good ? 'seal-check' : 'lightbulb')}<p>${text}</p></div>`;
}

export function monogram(name, tint = 'teal') {
  return `<span class="mono mono--${tint}" aria-hidden="true">${esc(name.charAt(0))}</span>`;
}

export function evidenceCard(id, ev, { found = true, fx = false } = {}) {
  if (!found) return `<article class="ev ev--missing"><span class="ev__code">${ev.code}</span><h4>Por descubrir</h4></article>`;
  return `<article class="ev" data-ev="${id}" ${fx ? `data-fx="ev-${id}"` : ''}>${ev.img ? `<img class="ev__img" src="${ev.img}" alt="" width="60" height="96">` : ''}<div><span class="ev__code">${ev.code}</span><h4>${ev.title}</h4><p>${ev.text}</p></div></article>`;
}

export function bar(key, value, label = '') {
  const v = Math.max(0, Math.min(1, value));
  return `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v * 100)}" ${label ? `aria-label="${esc(label)}"` : ''}><div class="bar__fill" data-bar="${key}" data-to="${v}" style="transform:scaleX(${v})"></div></div>`;
}
