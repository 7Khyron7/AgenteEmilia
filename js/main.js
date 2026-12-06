// Agencia 005 · Motor del juego (web 0.5.0)
// Pinta vistas a partir de los datos de la misión activa. No contiene texto del caso.
import { missions, getMission, isUnlocked, board as seasonBoard, boardOrder, nodeState } from './missions/index.js';
import * as store from './core/store.js';
import { sfx, setSound } from './core/audio.js';
import * as fx from './core/fx.js';
import * as ui from './core/ui.js';
import { icon, esc, btn, say } from './core/ui.js';
import { academyFor, allLessons, observationFigure, timeFigure, cipherFigure, mapFigure, proofFigure, generalCoach, studyAll } from './content/academy.js';
import gato from './puzzles/cucho-gato.js';
import radar, { SIZES as RADAR_SIZES } from './puzzles/signal-radar.js';
import hotspots from './puzzles/hotspots.js';
import timeline from './puzzles/timeline.js';
import cipher from './puzzles/cipher.js';
import maze from './puzzles/maze.js';
import board from './puzzles/deduction-board.js';
import choice from './puzzles/choice.js';
import runner from './puzzles/cucho-runner.js';
import inspection from './puzzles/scene-inspection.js';
import lock from './puzzles/dial-lock.js';
import gridpath from './puzzles/grid-path.js';
import routeorder from './puzzles/route-order.js';
import bells from './puzzles/bells.js';
import flower from './puzzles/word-flower.js';
import flash from './missions/flash-01.js';
import flash2 from './missions/flash-02.js';
import prologue from './content/prologue.js';

const PUZZLES = { hotspots, timeline, cipher, maze, board, choice, inspection, lock, gridpath, routeorder, flower, bells };
const GLOBAL_VIEWS = ['inicio', 'academia', 'estudio', 'progreso', 'relampago', 'relampago02', 'prologo', 'desafios', 'gato', 'duelo', 'radar'];
// Vistas de la Agencia (no pertenecen a un caso): navegación y panel lateral generales.
const AGENCY_VIEWS = ['inicio', 'estudio', 'progreso', 'relampago', 'relampago02', 'prologo', 'desafios', 'gato', 'duelo', 'radar'];
const isAgency = (v) => AGENCY_VIEWS.includes(v);
const $ = (id) => document.getElementById(id);

// ---------- Estado ----------
let G = store.loadGlobal();
let entry = getMission(G.mission);
if (!entry || !entry.ready) { entry = missions[0]; G.mission = entry.id; }
let mission = entry.def;
let M = store.loadMission(mission, G);
if (mission.migrateRuta) mission.migrateRuta(M);
setSound(G.sound);
// Partidas anteriores al prólogo: si ya habían empezado, no se les muestra de forma automática.
G.opened = G.opened || {};
if (G.prologue === undefined) G.prologue = !!(M.started || Object.keys(G.completed || {}).length);
Object.keys(G.completed || {}).forEach((id) => { G.opened[id] = true; });
if (M.started) G.opened[mission.id] = true;
let lastXP = null, lastView = null;

const missionXP = () => M.earned.reduce((n, id) => n + (mission.awards[id]?.[0] || 0), 0);
G.xp[mission.id] = missionXP();
const totalXP = () => Object.values(G.xp).reduce((a, b) => a + (b || 0), 0);
const level = (x) => 1 + Math.floor(x / 150);
const sceneById = (id) => mission.scenes.find((s) => s.id === id);
const currentView = () => (!G.prologue ? 'prologo' : GLOBAL_VIEWS.includes(G.view) || sceneById(G.view) ? G.view : 'inicio');

function pstate(id, kind) {
  const mod = PUZZLES[kind], cfg = mission.puzzles[id];
  if (!M.p[id]) M.p[id] = mod.init(cfg);
  else if (mod.fix) M.p[id] = mod.fix(M.p[id], cfg, !!M.solved[id], { mission });
  return M.p[id];
}

// ---------- Contexto que reciben los retos ----------
const ctx = {
  get m() { return M; },
  get g() { return G; },
  get mission() { return mission; },
  ui, fx, sfx,
  has: (id) => M.evidence.includes(id),
  spoke: (id) => M.talks.includes(id),
  save, update, announce,
  find: (id, el) => find(id, el),
  solve: (id, el) => solve(id, el),
};

function save() {
  G.xp[mission.id] = missionXP();
  if (mission.completeOn && M.solved[mission.completeOn]) { G.completed[mission.id] = true; if (mission.power) { G.powers = G.powers || {}; G.powers[mission.power.id] = true; } }
  store.saveMission(mission.id, M);
  store.saveGlobal(G);
}
function update(msg = '') { save(); render(); if (msg) announce(msg); }
function announce(text) { const a = $('announce'); a.textContent = ''; requestAnimationFrame(() => { a.textContent = text; }); }

function award(id) {
  if (M.earned.includes(id)) return 0;
  M.earned.push(id);
  return mission.awards[id]?.[0] || 0;
}

function notebookTarget() {
  const top = $('nbBtn');
  if (top && top.offsetParent !== null) return top;
  return document.querySelector('#side [data-action="notebook"]') || $('xpBtn');
}

function find(id, el) {
  if (ctx.has(id)) { announce('La evidencia ya está en el cuaderno'); return; }
  const rect = el?.getBoundingClientRect();
  const ev = mission.evidence[id];
  M.evidence.push(id);
  const xp = award(id);
  sfx.find();
  fx.mark('ev-' + id);
  update(`Evidencia añadida al cuaderno: ${ev.code}, ${ev.title}`);
  fx.fly(rect, notebookTarget(), ev.code);
  fx.toast({ title: `${ev.code} · ${ev.title}`, xp });
}

function solve(id, el) {
  if (M.solved[id]) return;
  const rect = el?.getBoundingClientRect();
  M.solved[id] = true;
  delete M.feedback[id];
  mission.onSolve?.(id, ctx);
  const xp = award(id);
  const final = id === mission.completeOn;
  if (final) { sfx.win(); fx.mark('win', 'burst'); } else sfx.solve();
  fx.mark('solved-' + id);
  update(final ? '¡Caso resuelto!' : '¡Reto superado!');
  fx.floatXP(xp, rect);
  fx.toast({ title: final ? '¡Caso resuelto!' : 'Reto superado', xp });
  if (final && mission.power) setTimeout(() => fx.toast({ title: mission.power.title, icon: icon('sparkle') }), 1600);
}

function talk(id) {
  const w = mission.witnesses[id];
  let xp = 0;
  if (!ctx.spoke(id)) { M.talks.push(id); xp = award(id); fx.mark('talk-' + id); }
  M.lastTalk = id;
  sfx.tap();
  update(`Declaración de ${w.name}: ${w.text}`);
  if (xp) fx.toast({ title: `Declaración de ${w.name}`, xp });
}

// ---------- Navegación ----------
function go(v) {
  if (!GLOBAL_VIEWS.includes(v) && !sceneById(v)) v = 'inicio';
  if (sceneById(v)) { M.started = true; G.opened[mission.id] = true; }
  const changed = G.view !== v;
  G.view = v;
  if (changed) fx.mark('view');
  update(changed ? viewTitle(v) : '');
  if (changed) scrollToContent();
}
function viewTitle(v) {
  return { prologo: 'Prólogo', desafios: 'Desafíos rápidos', gato: 'El Gato de Cucho', duelo: 'Duelo: El rastreo de la Torre', radar: 'Radar de señales', inicio: 'La Guarida', academia: 'Entrenamiento', estudio: 'Biblioteca de conocimientos', progreso: 'Mi progreso', relampago: FLASHES.r01.title, relampago02: FLASHES.r02.title }[v] || sceneById(v)?.title || '';
}
function scrollToContent() {
  const nav = $('nav'), topH = $('top').offsetHeight;
  const y = nav.getBoundingClientRect().top - topH - 8;
  if (y < 0 || y > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + y, behavior: fx.reduced() ? 'auto' : 'smooth' });
}

function switchMission(id) {
  const e = getMission(id);
  if (!e || !e.ready || !isUnlocked(e, G)) return;
  save();
  entry = e; mission = e.def; G.mission = id; M = store.loadMission(mission, G); if (mission.migrateRuta) mission.migrateRuta(M); G.view = 'inicio';
  update(`Expediente ${e.number}: ${e.title}`);
}

// ---------- Bloques de escena ----------
function actionsRow(items) {
  const list = items.filter((i) => !i.when || i.when(ctx));
  if (!list.length) return '';
  return `<div class="row row--actions">${list.map((i) => btn(i.label, {
    action: i.go ? 'go' : i.open, arg: i.go, cls: i.primary ? 'btn btn--primary' : 'btn',
    icon: i.open === 'notebook' ? 'book-open-text' : null, trail: i.primary ? 'arrow-right' : null,
  })).join('')}</div>`;
}

function lockedBox(b) {
  const action = b.go ? 'go' : b.open;
  return `<div class="locked">${icon('lock-simple', 'locked__ic')}<div>${b.title ? `<h3>${b.title}</h3>` : ''}<p>${b.text}</p>${action ? btn(b.label || 'Volver', { action, arg: b.go, cls: 'btn btn--small', trail: 'arrow-right' }) : ''}</div></div>`;
}

function helpPanel(id, cfg) {
  const total = cfg.hints.length, n = M.hints[id] || 0;
  let last = M.tutor[id];
  if (typeof last === 'number') last = 'c' + last;
  const hintLabel = !n ? `Pista de Cucho 1/${total}` : n < total ? `Otra pista ${n + 1}/${total}` : `Última pista ${total}/${total}`;
  const chips = [
    `<button type="button" class="chip chip--hint ${last === 'h' ? 'is-on' : ''}" data-action="hint" data-arg="${id}" ${n >= total && last === 'h' ? 'disabled' : ''}>${icon('lightbulb')}<span>${hintLabel}</span></button>`,
    ...(cfg.coach ? cfg.coach.prompts.map(([q], i) => `<button type="button" class="chip ${last === 'c' + i ? 'is-on' : ''}" data-action="coach" data-arg="${id}:${i}">${q}</button>`) : []),
  ].join('');
  let answer = '';
  if (last === 'h' && n) answer = cfg.hints[n - 1];
  else if (last && last[0] === 'c' && cfg.coach) answer = cfg.coach.prompts[Number(last.slice(1))]?.[1] || '';
  return `<aside class="help" aria-label="Ayuda de Cucho"><div class="help__head"><img class="help__face" src="${ui.face('cucho', 'curioso')}" alt="" width="44" height="44"><p><strong>¿Necesitas ayuda?</strong> Pedir ayuda no resta puntos.</p></div><div class="chips">${chips}</div>${answer ? `<div data-fx="help-${id}">${say('cucho', last === 'h' ? 'curioso' : 'jugueton', answer)}</div>` : ''}</aside>`;
}

function puzzleBlock(b) {
  const mod = PUZZLES[b.kind], cfg = mission.puzzles[b.id], solved = !!M.solved[b.id];
  const open = !b.requires || b.requires(ctx);
  const head = b.title ? `<header class="puzzle__head"><h3>${b.title}</h3>${solved ? `<span class="tag tag--good">${icon('check')}Resuelto</span>` : ''}</header>${b.skill ? `<p class="puzzle__skill">Habilidad: ${b.skill}</p>` : ''}` : '';
  const body = open
    ? mod.render(ctx, cfg, pstate(b.id, b.kind), b.id) + (!solved && cfg.hints ? helpPanel(b.id, cfg) : '')
    : lockedBox({ text: b.locked?.text || 'Todavía no está disponible.', go: b.locked?.go, label: b.locked?.label });
  return `<section class="puzzle ${b.title ? '' : 'puzzle--bare'} ${solved ? 'is-solved' : ''}" data-puzzle="${b.id}" data-kind="${b.kind}" ${open ? 'data-mount' : ''}>${head}${body}</section>`;
}

function witnessesBlock() {
  return `<div class="witnesses">${Object.entries(mission.witnesses).map(([k, w]) => {
    const done = ctx.spoke(k);
    return `<article class="wit ${done ? 'is-done' : ''} ${M.lastTalk === k ? 'is-last' : ''}">
      <div class="wit__head">${w.face ? `<img class="wit__face" src="${ui.face(w.face)}" alt="" width="56" height="64">` : ui.monogram(w.name, w.tint)}<div><h3>${w.name}</h3><p class="small">${w.role}</p></div>${done ? `<span class="tag tag--good">${icon('check')}Declaró</span>` : ''}</div>
      ${done ? `<blockquote class="wit__quote" data-fx="talk-${k}">${w.text}</blockquote>` : btn(`Hablar con ${w.name}`, { action: 'talk', arg: k, cls: 'btn btn--primary', icon: 'chat-circle-dots' })}
    </article>`;
  }).join('')}</div>`;
}

// Carpeta de conservación manila (SVG inline, paleta de la llave de academy.js tablePicture).
function collectFolderSvg() {
  return `<svg class="collect__art" viewBox="0 0 96 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <rect x="14" y="5" width="32" height="12" rx="3" fill="#deb65e" stroke="#775019" stroke-width="2.5"/>
  <rect x="10" y="11" width="76" height="50" rx="4" fill="#e9c477" stroke="#775019" stroke-width="2.5"/>
  <rect x="18" y="17" width="44" height="9" rx="1" fill="#fdf6e3" stroke="#cdb57e" stroke-width="1.5"/>
  <rect x="23" y="22" width="44" height="9" rx="1" fill="#fdf6e3" stroke="#cdb57e" stroke-width="1.5"/>
  <path d="M10 25h34l6 7h36v29H10Z" fill="#deb65e" stroke="#775019" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="30" cy="43" r="5" fill="#f3e3bb" stroke="#775019" stroke-width="2"/>
  <circle cx="66" cy="43" r="5" fill="#f3e3bb" stroke="#775019" stroke-width="2"/>
  <path d="M34.5 40.5Q48 33 61.5 40.5" fill="none" stroke="#775019" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}

function collectBlock(b) {
  const ev = mission.evidence[b.id];
  if (ctx.has(b.id)) return `<div class="evgrid evgrid--one">${ui.evidenceCard(b.id, ev, { fx: true })}</div>`;
  const art = ev.img ? `<img class="collect__art" src="${ev.img}" alt="" width="48" height="76">` : collectFolderSvg();
  return `<button type="button" class="collect collect--big" data-action="collect" data-arg="${b.id}">${art}<span class="collect__txt"><strong>${b.cta || b.label}</strong><small>${b.label} · ${ev.code} · se guardará en tu cuaderno</small></span>${icon('plus', 'ic--trail')}</button>`;
}

function endingBlock() {
  const e = mission.ending, next = mission.unlocks && getMission(mission.unlocks.mission);
  return `<section class="win" data-fx="win">
    <div class="win__copy"><h2>${e.title}</h2>${e.paragraphs.map((p) => `<p>${p}</p>`).join('')}</div>
    <div class="secret"><img src="${e.secret.img}" alt="${e.secret.alt || ''}" height="116"><div><h3>${e.secret.title}</h3><p>${e.secret.text} <strong class="secret__code">${e.secret.code}</strong>. ${e.secret.question}</p>${next ? `<p class="secret__next">${icon('key')}Expediente ${next.number} desbloqueado en la Guarida.</p>` : ''}</div></div>
  </section>${e.comic ? `<section class="comicstrip" data-fx="comic"><h3>${e.comic.title}</h3>${e.comic.lines.map((l) => say(l.who, l.mood, l.text)).join('')}</section>` : ''}${say(e.say.who, e.say.mood, e.say.text)}${mission.power ? `<section class="power" data-fx="power"><div class="power__art"><img src="./assets/cast/cucho-intuicion.webp" alt="Cucho, con los ojos cerrados, olfatea el aire rodeado de un aura dorada" width="445" height="520"></div><div><p class="power__tag">${icon('sparkle')} Poder desbloqueado</p><h3>${mission.power.title}</h3><p>${mission.power.text}</p>${say('cucho', 'jugueton', mission.power.say)}</div></section>` : ''}${e.call ? `<div class="call">${ui.sceneArt({ src: e.call.art, w: 1376, h: 768, alt: e.call.alt }, e.call.caption)}${e.call.lines.map((l) => say(l.who, l.mood, l.text)).join('')}</div>` : ''}${seasonCard()}`;
}

function evidenceGroup(b) {
  const found = b.ids.filter(ctx.has);
  if (!found.length) return '';
  return `<section class="evgroup"><h3>${b.title} <span class="count">${found.length}/${b.ids.length}</span></h3><div class="evgrid">${b.ids.map((id) => ui.evidenceCard(id, mission.evidence[id], { found: ctx.has(id), fx: true })).join('')}</div></section>`;
}

function renderBlock(b) {
  if (b.when && !b.when(ctx)) return '';
  switch (b.type) {
    case 'say': return say(b.who, b.mood, b.text);
    case 'split': return `<div class="split">${b.blocks.map(renderBlock).join('')}</div>`;
    case 'art': return ui.sceneArt(mission.art[b.art], b.caption);
    case 'note': return `<div class="brief ${b.letter ? 'brief--letter' : ''}">${b.face ? `<img class="brief__face" src="${ui.face(b.face)}" alt="" width="56" height="64">` : icon(b.icon || 'map-trifold', 'brief__ic')}<div><h3>${b.title}</h3><p>${b.text}</p></div></div>`;
    case 'actions': return actionsRow(b.items);
    case 'evidence': return evidenceGroup(b);
    case 'witnesses': return witnessesBlock();
    case 'locked': return lockedBox(b);
    case 'collect': return collectBlock(b);
    case 'puzzle': return puzzleBlock(b);
    case 'ending': return endingBlock();
    default: return '';
  }
}

function sceneHead(title, sub, art, caption) {
  return `<header class="scene-head ${art ? '' : 'scene-head--plain'}">${art ? ui.sceneArt(art, caption) : ''}<div class="scene-head__text"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div></header>`;
}

function sceneView(sc) {
  return sceneHead(sc.title, sc.sub, sc.art && mission.art[sc.art], sc.caption) + sc.blocks.map(renderBlock).join('');
}

// ---------- Vistas globales ----------
// ---------- Prólogo ----------
let prolStep = 0, prolTimer = 0;
function prologueView() {
  const P = prologue.panels, step = prolStep;
  const dots = `<span class="prolog__dots" aria-hidden="true">${P.map((_, i) => `<i class="${i === step ? 'is-on' : i < step ? 'is-done' : ''}"></i>`).join('')}<i class="${step >= P.length ? 'is-on' : ''}"></i></span>`;
  if (step < P.length) {
    const p = P[step];
    return `<section class="prolog" aria-label="Prólogo, viñeta ${step + 1} de ${P.length}">
      <figure class="prolog__panel"><img src="${p.img}" alt="${esc(p.alt)}" width="1376" height="768" style="object-position:${p.pos || '50% 50%'}"><figcaption class="prolog__cap">${p.text}</figcaption></figure>
      <div class="prolog__bar">${dots}<div class="row">${btn('Saltar', { action: 'prolog', arg: 'skip', cls: 'btn btn--quiet btn--small' })}${btn('Siguiente', { action: 'prolog', arg: 'next', cls: 'btn btn--gold', trail: 'arrow-right' })}</div></div>
    </section>`;
  }
  return `<section class="prolog prolog--call">
    <h1 class="prolog__title">Agencia 005 · Los cinco secretos</h1>
    ${ui.sceneArt({ src: './assets/scenes/videollamada.webp', w: 1376, h: 560, pos: '50% 30%', alt: 'Emilia conversa por videollamada con su papá, que está en una carpa de expedición' }, 'Videollamada desde la expedición')}
    ${prologue.call.map((l) => say(l.who, l.mood, l.text)).join('')}
    <div class="row row--actions">${btn('¡Acepto la misión!', { action: 'accept', cls: 'btn btn--gold btn--lg', trail: 'arrow-right' })}${btn('Escuchar otra vez', { action: 'prolog', arg: 'replay', cls: 'btn btn--quiet', icon: 'arrow-counter-clockwise' })}</div>
    <div class="prolog__bar">${dots}</div>
  </section>`;
}
// Las viñetas avanzan solas según el largo del texto (o con «Siguiente»).
function schedulePrologue(v) {
  clearTimeout(prolTimer);
  if (v !== 'prologo' || prolStep >= prologue.panels.length) return;
  const step = prolStep, ms = Math.max(7000, Math.min(13000, prologue.panels[step].text.length * 70));
  prolTimer = setTimeout(() => {
    if (currentView() !== 'prologo' || prolStep !== step) return;
    prolStep += 1; render();
    const p = prologue.panels[prolStep]; announce(p ? p.text : 'Videollamada de papá');
  }, ms);
}

// ---------- Misión Relámpago (Cucho 01 y 02: mismo motor, escenarios distintos) ----------
const FLASHES = { r01: flash, r02: flash2 };
const FLASH_VIEW = { relampago: 'r01', relampago02: 'r02' };
const flashFor = (v) => FLASHES[FLASH_VIEW[v]] || flash;
const curFlash = () => flashFor(G.view);
const openFlash = (f) => !f.requires || !!G.completed[f.requires];
const flashOpen = () => openFlash(curFlash());

function flashCard(id) {
  const f = FLASHES[id || 'r01'];
  const open = openFlash(f), done = !!G.completed[f.id], best = G.flash?.[f.id]?.best;
  const status = done ? `Completada${best ? ` · mejor tiempo ${best} s` : ''}` : open ? `+${f.xp} XP · unos 45 segundos` : f.lockedText;
  return `<article class="flashcard ${open ? '' : 'is-locked'}">
    <div class="flashcard__art"><img src="${f.art.card}" alt="${esc(f.title)}" width="390" height="240"></div>
    <div class="flashcard__body"><h3>${f.title}</h3><p>${f.teaser}</p><p class="small">${status}</p>
      ${open ? btn(done ? 'Jugar otra vez' : 'Jugar ahora', { action: 'go', arg: Object.keys(FLASH_VIEW).find((k) => FLASH_VIEW[k] === f.id), cls: 'btn btn--gold', trail: 'arrow-right' }) : `<span class="tag">${icon('lock-simple')}Bloqueada</span>`}</div>
  </article>`;
}

function flashView() {
  const f = curFlash();
  const head = sceneHead(f.title, f.teaser);
  if (!openFlash(f)) return head + lockedBox({ text: f.lockedText + ' Podrás perseguir la pista cuando avances la temporada.', go: 'inicio', label: 'Volver a la Guarida' });
  return head + `<section class="flash" data-flash>${runner.render(f)}</section>`;
}

function flashWin(stats) {
  const f = curFlash();
  const first = !G.completed[f.id];
  G.flash = G.flash || {};
  const prev = G.flash[f.id] || {};
  G.flash[f.id] = { ...prev, wins: (prev.wins || 0) + 1, best: prev.best ? Math.min(prev.best, stats.seconds) : stats.seconds };
  let xp = 0;
  let charge = 0;
  if (first) { G.completed[f.id] = true; G.xp[f.id] = f.xp; xp = f.xp; }
  else if ((G.charges || 0) < 3) { G.charges = (G.charges || 0) + 1; charge = G.charges; }
  save(); renderTop();
  if (xp) fx.toast({ title: 'Pista recuperada', xp });
  else if (charge) fx.toast({ title: `+1 carga de Intuición (${charge}/3)`, icon: icon('sparkle') });
  announce(xp ? `¡Pista recuperada! Ganaste ${xp} XP.` : '¡Pista recuperada!');
  return { xp, charge, charges: G.charges || 0 };
}
const runnerApi = {
  sfx, ui, announce, reduced: fx.reduced, onWin: flashWin,
  soundOn: () => !!G.sound,
  introSeen: () => !!G.flash?.[curFlash().id]?.introSeen,
  markIntroSeen: () => { const f = curFlash(); G.flash = G.flash || {}; G.flash[f.id] = { ...(G.flash[f.id] || {}), introSeen: true }; store.saveGlobal(G); },
};

// ---------- Tablero de la temporada ----------
const nodeLabel = (id) => { const n = seasonBoard.nodes[id]; return n.kind === 'case' ? `Caso ${n.number}` : n.kind === 'flash' ? `Cucho ${n.number}` : n.kind === 'duel' ? 'Duelo' : 'Gran final'; };

function nodeAction(id, state) {
  const n = seasonBoard.nodes[id];
  if (state !== 'current' && state !== 'done') return '';
  if (n.kind === 'flash' || n.kind === 'duel') return btn(state === 'done' ? 'Otra vez' : 'Jugar', { action: 'go', arg: n.view, cls: 'btn btn--small btn--gold' });
  const sb = sobreState(id);
  return btn(sb === 'done' ? 'Informe' : sb === 'new' ? 'Abrir sobre' : 'Continuar', { action: 'sobre', arg: id, cls: 'btn btn--small btn--primary' });
}

function nodeStatus(id, state) {
  const n = seasonBoard.nodes[id], i = boardOrder.indexOf(id);
  if (state === 'locked') return `Se abre al completar ${nodeLabel(boardOrder[i - 1])}`;
  if (state === 'soon') return 'Próximo episodio';
  if (n.kind === 'duel') return state === 'done' ? 'Completado' : `+${n.xp} XP`;
  if (n.kind === 'flash') { const best = G.flash?.[id]?.best; return state === 'done' ? (best ? `Mejor tiempo: ${best} s` : 'Completada') : `+${FLASHES[id]?.xp ?? FLASHES.r01.xp} XP`; }
  if (state === 'done') return 'Resuelto';
  if (id === mission.id) { const d = mission.tasks.filter((t) => t.done(ctx)).length; return `${d}/${mission.tasks.length} etapas`; }
  return 'Disponible';
}

function boardTile(id) {
  const n = seasonBoard.nodes[id], st = nodeState(id, G);
  const visual = st === 'locked'
    ? (n.art && !n.art.includes('/items/') ? `<img class="is-teaser" src="${n.art}" alt="" loading="lazy"><span class="tile__lock tile__lock--over">${icon('lock-simple')}</span>` : `<span class="tile__lock">${icon('lock-simple')}</span>`)
    : n.art ? `<img class="${n.kind === 'flash' || n.art.includes('/items/') ? 'is-contain' : ''}" src="${n.art}" alt="" loading="lazy">` : `<span class="tile__lock">${icon(n.kind === 'final' ? 'trophy' : 'key')}</span>`;
  return `<article class="tile tile--${st} tile--${n.kind}">
    <div class="tile__art">${visual}${st === 'done' ? `<span class="tile__seal">${icon('seal-check')}</span>` : ''}</div>
    <div class="tile__body"><span class="tile__label">${nodeLabel(id)}</span><h3>${st === 'locked' && n.kind !== 'final' ? 'Bloqueado' : n.title}</h3><p class="tile__status">${nodeStatus(id, st)}</p>${nodeAction(id, st)}</div>
  </article>`;
}

function boardBadge(id) {
  const n = seasonBoard.nodes[id], st = nodeState(id, G);
  const inner = st === 'locked' || !n.art ? `<span class="cbadge__lock">${icon(st === 'locked' ? 'lock-simple' : 'paw-print')}</span>` : `<img src="${n.art}" alt="">`;
  const label = `${nodeLabel(id)}: ${st === 'locked' ? 'bloqueada' : st === 'soon' ? 'próximo episodio' : n.title}`;
  const body = `${inner}${st === 'done' ? `<span class="cbadge__seal">${icon('check')}</span>` : ''}`;
  return `<div class="cbadge cbadge--${st}">${n.ready && (st === 'current' || st === 'done')
    ? `<button type="button" class="cbadge__btn" data-action="go" data-arg="${n.view}" aria-label="${esc(label)}">${body}</button>`
    : `<span class="cbadge__btn" role="img" aria-label="${esc(label)}">${body}</span>`}<span class="cbadge__name">${nodeLabel(id)}</span></div>`;
}

function boardView() {
  return `<section class="season" aria-labelledby="seasonTitle"><h2 id="seasonTitle">${seasonBoard.title}</h2>
    <ol class="season__blocks">${seasonBoard.blocks.map(([a, f, b], i) => `<li class="sblock"><div class="sblock__grid">${boardTile(a)}${boardTile(b)}</div>${boardBadge(f)}</li>${seasonBoard.bridges?.[i] ? `<li class="sbridge">${boardBadge(seasonBoard.bridges[i])}</li>` : ''}`).join('')}</ol></section>`;
}

// ---------- Escritorio de la Guarida: un sobre por caso ----------
const CASE_IDS = boardOrder.filter((id) => seasonBoard.nodes[id].kind === 'case');
function sobreState(id) {
  const st = nodeState(id, G);
  if (st === 'done' || st === 'locked' || st === 'soon') return st;
  return G.opened[id] ? 'open' : 'new';
}
const SOBRE_IMG = { new: 'sobre-cerrado', open: 'sobre-abierto', done: 'sobre-resuelto', locked: 'sobre-cerrado', soon: 'sobre-cerrado' };
function sobreArt(id, state) {
  return `<div class="sobre__art"><img src="./assets/items/${SOBRE_IMG[state]}.webp" alt="" decoding="async">${state === 'new' ? '<img class="sobre__seal" src="./assets/items/sello-roto.webp" alt="">' : ''}${state === 'done' ? '<span class="sobre__stamp">Resuelto</span>' : ''}<span class="sobre__num">Nº ${seasonBoard.nodes[id].number}</span>${state === 'locked' ? `<span class="sobre__lock">${icon('lock-simple')}</span>` : ''}</div>`;
}
function sobreStatus(id, state) {
  if (state === 'locked') return `Se abre al completar ${nodeLabel(boardOrder[boardOrder.indexOf(id) - 1])}`;
  if (state === 'soon') return 'Próximo episodio';
  if (state === 'done') return 'Caso resuelto';
  if (state === 'new') return 'Sobre sellado: ábrelo para empezar';
  if (id === mission.id) { const d = mission.tasks.filter((t) => t.done(ctx)).length; return `En curso · ${d}/${mission.tasks.length} etapas`; }
  return 'En curso';
}
function sobreButton(id, state) {
  if (state === 'new') return btn('Abrir el sobre', { action: 'sobre', arg: id, cls: 'btn btn--gold btn--lg', trail: 'arrow-right' });
  if (state === 'open') return btn('Continuar', { action: 'sobre', arg: id, cls: 'btn btn--primary btn--lg', trail: 'arrow-right' });
  if (state === 'done') return btn('Ver informe', { action: 'sobre', arg: id, cls: 'btn' });
  return '';
}
function deskView() {
  const cur = boardOrder.find((x) => nodeState(x, G) !== 'done');
  const cn = cur && seasonBoard.nodes[cur];
  let hero = '';
  if (!cur) hero = `<div class="desk__msg">${icon('trophy')}<p>¡Temporada completa! Todos los sobres están archivados.</p></div>`;
  else if (cur === 'r01' && G.completed.m01) hero = `<article class="blown"><img src="./assets/scenes/plano-ventana.webp" alt="Una ráfaga abre la ventana redonda de la Guarida y el plano sale volando del sobre; Cucho salta del escritorio para atraparlo" width="1376" height="768"><div class="blown__body"><span class="sobre__label">Sobre 02 · falta el plano</span><h3>¡El plano se vuela!</h3><p>Papá dejó el Sobre 02 en el escritorio, pero la ventana estaba abierta: una ráfaga se llevó el plano que lleva al Salón del Relojero.</p>${btn('¡Atrápalo, Cucho!', { action: 'go', arg: 'relampago', cls: 'btn btn--gold btn--lg', trail: 'arrow-right' })}</div></article>`;
  else if (cn.kind === 'duel') hero = `<article class="sobre sobre--big sobre--duel"><div class="sobre__art"><img src="./assets/items/brujula.webp" alt=""></div><div class="sobre__body"><span class="sobre__label">Duelo · antes del Sobre 03</span><h3>${cn.title}</h3><p>Al salir del salón, la aguja de la brújula tiembla: hay interferencia. Abre el radar de la Agencia y triangula la señal de la Torre del Reloj… ¿alguien más está rastreando la misma frecuencia?</p><p class="small">+${cn.xp} XP · unos 5 minutos</p>${btn('Abrir el radar', { action: 'go', arg: 'duelo', cls: 'btn btn--gold btn--lg', trail: 'arrow-right' })}</div></article>`;
  else if (cn.kind === 'flash' && cn.ready) hero = flashCard(cur);
  else if (cn.kind === 'case') {
    const st = sobreState(cur);
    hero = `<article class="sobre sobre--big sobre--${st}" data-sobre="${cur}">${sobreArt(cur, st)}<div class="sobre__body"><span class="sobre__label">${nodeLabel(cur)}</span><h3>${cn.title}</h3>${cn.teaser ? `<p>${cn.teaser}</p>` : ''}<p class="small">${sobreStatus(cur, st)}</p>${sobreButton(cur, st)}</div></article>`;
  } else hero = `<div class="desk__msg">${icon('lock-simple')}<p>${cn.title}: ${nodeStatus(cur, nodeState(cur, G))}.</p></div>`;
  const row = boardOrder.map((id) => {
    const n = seasonBoard.nodes[id];
    if (n.kind === 'case') {
      const st = sobreState(id), act = st === 'new' || st === 'open' || st === 'done';
      const inner = `${sobreArt(id, st)}<span class="minisobre__label">${nodeLabel(id)}</span>`, label = `${nodeLabel(id)}: ${n.title}. ${sobreStatus(id, st)}`;
      return `<li class="minisobre minisobre--${st} ${id === cur ? 'is-current' : ''}">${act ? `<button type="button" data-action="sobre" data-arg="${id}" aria-label="${esc(label)}">${inner}</button>` : `<span role="img" aria-label="${esc(label)}">${inner}</span>`}</li>`;
    }
    const st = nodeState(id, G), can = n.ready && (st === 'current' || st === 'done');
    const inner = `<span class="token__ic">${icon(n.kind === 'final' ? 'trophy' : st === 'locked' ? 'lock-simple' : n.kind === 'duel' ? 'compass' : 'paw-print')}</span><span class="token__label">${nodeLabel(id)}</span>`;
    const label = `${nodeLabel(id)}: ${st === 'locked' ? 'bloqueado' : n.title}`;
    return `<li class="token token--${st} token--${n.kind}">${can ? `<button type="button" data-action="go" data-arg="${n.view}" aria-label="${esc(label)}">${inner}</button>` : `<span role="img" aria-label="${esc(label)}">${inner}</span>`}</li>`;
  }).join('');
  return `<section class="desk" aria-labelledby="deskTitle"><h2 id="deskTitle">Tu escritorio</h2>${hero}<ol class="desk__row" aria-label="Expedientes de la temporada">${row}</ol></section>`;
}

// Puntos por habilidad del caso activo
const skillXP = (k) => M.earned.reduce((n, id) => n + (mission.awards[id]?.[1] === k ? mission.awards[id][0] : 0), 0);
const skillMax = (k) => Object.values(mission.awards).filter((v) => v[1] === k).reduce((n, v) => n + v[0], 0);

// Tarjeta de la temporada: casos resueltos, experiencia total y habilidades del caso
function seasonCard(showSkills = true) {
  const done = CASE_IDS.filter((id) => G.completed[id]).length, x = totalXP(), lv = level(x), into = x % 150;
  const minis = CASE_IDS.map((id) => { const st = sobreState(id); return `<span class="mini mini--${st}"><img src="./assets/items/${SOBRE_IMG[st]}.webp" alt=""><b>${seasonBoard.nodes[id].number}</b></span>`; }).join('');
  const skills = Object.entries(mission.skills).filter(([k]) => skillXP(k) > 0).map(([, t]) => `<span class="badge">${icon('seal-check')}${t}</span>`).join('');
  return `<section class="seasoncard" aria-label="Progreso de la temporada">
    <div class="seasoncard__head"><h3>Temporada 1 · ${done} de ${CASE_IDS.length} casos resueltos</h3><span class="tag tag--good">Nivel ${lv}</span></div>
    <div class="seasoncard__minis" aria-hidden="true">${minis}</div>
    <div class="meter"><span>Experiencia total</span><strong>${x} XP</strong></div>${ui.bar('season-xp', into / 150, `Experiencia hacia el nivel ${lv + 1}`)}<p class="small">Faltan ${150 - into} XP para el nivel ${lv + 1}.</p>
    ${showSkills && skills ? `<div><h4>Habilidades del Caso ${mission.number}</h4><div class="badges">${skills}</div></div>` : ''}
  </section>`;
}

function guarida() {
  return sceneHead('La Guarida', 'Tu escritorio, tus expedientes y el mapa de la temporada.', { src: './assets/scenes/guarida.webp', w: 1376, h: 520, pos: '50% 78%', alt: 'Central secreta de la Agencia 005 en el ático de la biblioteca: estanterías, un estandarte con la brújula dorada, pantallas con un mapa del mundo y Cucho durmiendo en un puf' }, 'La central de la Agencia 005')
    + deskView()
    + `<details class="season-fold"><summary>${icon('map-trifold')}Ver el mapa de la temporada</summary>${boardView()}</details>`
    + `<p class="center">${btn('Ver el prólogo otra vez', { action: 'prologue', cls: 'btn btn--quiet btn--small', icon: 'eye' })}</p>`;
}

// ---------- Temporada completa (todos los casos) ----------
// Estado guardado de cada caso abierto o resuelto, en orden de la temporada.
function seasonCases() {
  return missions.filter((e) => e.ready && (G.opened[e.id] || G.completed[e.id] || e.id === mission.id && M.started))
    .map((e) => ({ e, def: e.def, st: e.id === mission.id ? M : store.loadMission(e.def, G) }));
}
const caseSkillXP = (def, st, k) => st.earned.reduce((n, id) => n + (def.awards[id]?.[1] === k ? def.awards[id][0] : 0), 0);
const caseSkillMax = (def, k) => Object.values(def.awards).filter((v) => v[1] === k).reduce((n, v) => n + v[0], 0);
const caseXP = (def, st) => st.earned.reduce((n, id) => n + (def.awards[id]?.[0] || 0), 0);
const charges = () => G.charges || 0;

// Recompensa común de los desafíos rápidos: +1 carga de Intuición (máximo 3).
function addCharge(title) {
  let charge = 0;
  if (charges() < 3) { G.charges = charges() + 1; charge = G.charges; }
  save(); renderTop(); $('side').innerHTML = renderSide(currentView());
  fx.toast(charge ? { title: `${title} · +1 carga de Intuición (${charge}/3)`, icon: icon('sparkle') } : { title: `${title} · cargas al máximo (3/3)`, icon: icon('sparkle') });
  return { charge, charges: charges() };
}
const gatoApi = {
  sfx, ui, announce, reduced: fx.reduced,
  onWin: () => { G.gato = { ...(G.gato || {}), wins: (G.gato?.wins || 0) + 1 }; return addCharge('¡Le ganaste a Cucho!'); },
};

// Tarjetas de los desafíos rápidos (en la vista de desafíos y en el panel lateral)
function challenges() {
  const board = seasonBoard.nodes;
  const flashRow = (id) => {
    const n = board[id], f = FLASHES[id], view = Object.keys(FLASH_VIEW).find((k) => FLASH_VIEW[k] === id);
    const st = nodeState(id, G), ok = openFlash(f);
    return { id, title: n.title, text: 'Persecución de Cucho. Repetirla te da cargas de Intuición.', icon: 'sparkle', art: f.art.card, go: view, open: ok && (st === 'current' || st === 'done'), meta: G.flash?.[id]?.best ? `Mejor tiempo: ${G.flash[id].best} s` : ok ? 'Disponible' : f.lockedText };
  };
  return [
    { id: 'gato', title: 'El Gato de Cucho', text: 'Tres en línea contra Cucho: clásico o gato infinito, en tres dificultades.', icon: 'paw-print', art: ui.face('cucho', 'jugueton'), go: 'gato', open: true, meta: G.gato?.wins ? `${G.gato.wins} ${G.gato.wins === 1 ? 'partida ganada' : 'partidas ganadas'}` : 'Nuevo' },
    flashRow('r01'),
    flashRow('r02'),
    { id: 'radar', title: 'Radar de señales', text: 'Triangula señales en el mapa de Puerto Bruma: tres tamaños y un mapa distinto cada vez.', icon: 'compass', art: './assets/items/brujula.webp', go: 'radar', open: !!G.completed.d01, meta: G.completed.d01 ? (G.radar?.wins ? `${G.radar.wins} ${G.radar.wins === 1 ? 'mapa resuelto' : 'mapas resueltos'}` : 'Disponible') : 'Se abre con el duelo «El rastreo de la Torre»' },
  ];
}
function challengeCard(c) {
  const inner = `<img class="chal__art" src="${c.art}" alt="" loading="lazy"><span class="chal__body"><strong>${c.title}</strong><small>${c.text}</small><span class="chal__meta">${c.open ? icon(c.icon) : icon('lock-simple')}${c.meta}</span></span>`;
  return c.open ? `<button type="button" class="chal" data-action="go" data-arg="${c.go}">${inner}${icon('arrow-right', 'ic--trail')}</button>` : `<div class="chal is-locked" aria-disabled="true">${inner}</div>`;
}
// ---------- Radar: duelo (historia) y desafío rápido ----------
const radarBase = {
  sfx, ui, announce, reduced: fx.reduced,
  tutDone: () => !!G.tut?.radar,
  tutSeen: () => { G.tut = { ...(G.tut || {}), radar: true }; save(); },
};
const duelApi = { ...radarBase, mode: 'story', onWin: () => {
  const n = seasonBoard.nodes.d01, first = !G.completed.d01;
  if (first) { G.completed.d01 = true; G.xp.d01 = n.xp; save(); renderTop(); $('side').innerHTML = renderSide(currentView()); fx.toast({ title: 'Triangulación perfecta', xp: n.xp }); setTimeout(() => fx.toast({ title: 'Nuevo desafío: Radar de señales', icon: icon('compass') }), 1500); return { xp: n.xp }; }
  return addCharge('Triangulación perfecta');
} };
const quickApi = { ...radarBase, mode: 'quick', onWin: () => { G.radar = { ...(G.radar || {}), wins: (G.radar?.wins || 0) + 1 }; return addCharge('Mapa resuelto'); } };
function dueloView() {
  const open = nodeState('d01', G) !== 'locked';
  const head = sceneHead('El rastreo de la Torre', 'La aguja de la brújula tiembla: triangula la señal de la Torre del Reloj en el radar de la Agencia.');
  if (!open) return head + lockedBox({ text: 'El duelo se abre al resolver el Caso 02.', go: 'inicio', label: 'Volver a la Guarida' });
  return head + say('emi', 'determinada', 'La aguja apunta al casco antiguo de Puerto Bruma, pero hay interferencia. Con el radar de la Agencia podemos encontrar tres balizas y triangular la torre.')
    + `<section class="radar-wrap" data-radar-root></section>`;
}
function radarView() {
  const size = G.radarSize || 'medio';
  return sceneHead('Radar de señales', 'Encuentra las 3 balizas sin pisar las interferencias. Cada partida usa un mapa y un tablero distintos.')
    + `<div class="chips" role="group" aria-label="Tamaño del tablero">${['facil', 'medio', 'dificil'].map((k) => `<button type="button" class="chip ${size === k ? 'is-on' : ''}" data-action="radarsize" data-arg="${k}" aria-pressed="${size === k}">${RADAR_SIZES[k].label}</button>`).join('')}</div>`
    + `<section class="radar-wrap" data-radar-root></section>`
    + actionsRow([{ label: 'Más desafíos', go: 'desafios' }, { label: 'Volver a la Guarida', go: 'inicio' }]);
}

function desafiosView() {
  return sceneHead('Desafíos rápidos', 'Partidas cortas para practicar lógica y reflejos. Ganarlas te da cargas de Intuición para los casos.')
    + `<p class="charges">${icon('sparkle')} Cargas de Intuición: <strong>${charges()}/3</strong></p>`
    + `<div class="chals">${challenges().map(challengeCard).join('')}</div>`
    + actionsRow([{ label: 'Volver a la Guarida', go: 'inicio' }]);
}
function gatoView() {
  return sceneHead('El Gato de Cucho', 'Tres en línea contra Cucho. ¿Podrás ganarle a un gato en el juego del gato?')
    + `<section class="gato-wrap" data-gato-root></section>`
    + actionsRow([{ label: 'Más desafíos', go: 'desafios' }, { label: 'Volver a la Guarida', go: 'inicio' }]);
}

// Figuras por tipo de lección; las revelables (cipher/map) reciben `done` para pintar su estado resuelto.
const FIGURES = { observe: observationFigure, time: timeFigure, cipher: cipherFigure, map: mapFigure, proof: proofFigure };

function academyView() {
  const ac = academyFor(mission.id), lessons = ac.lessons;
  const A = G.academy, count = lessons.filter((l) => A.done[l.id]).length;
  // Carrusel: la lección vista (ficha) si es válida; si no, la primera pendiente. `view` persiste a propósito.
  const openId = lessons.some((l) => l.id === A.view) ? A.view : lessons.find((l) => !A.done[l.id])?.id ?? null;
  const openL = lessons.find((l) => l.id === openId) || null;
  const nextL = lessons.find((l) => !A.done[l.id] && l.id !== openId) || null;
  const dest = (M.started && mission.next(ctx)?.scene) || mission.scenes[0].id;
  const brief = mission.briefing.map(renderBlock).join('');
  const sobre = M.started
    ? `<details class="briefing briefing--fold"><summary>Volver a leer lo que trae el sobre</summary>${brief}</details>`
    : `<section class="briefing" data-fx="briefing"><h3>${icon('map-trifold')} Lo que trae el sobre</h3>${brief}</section>`;
  const card = (l, i) => {
    const done = !!A.done[l.id], pick = A.pick[l.id];
    const opts = l.opts.map((o, j) => `<button type="button" class="choice ${pick === j ? 'is-on' : ''}" data-action="lesson" data-arg="${l.id}:${j}" aria-pressed="${pick === j}" ${done ? 'disabled' : ''}>${icon(pick === j ? 'check' : 'circle')}<span>${o}</span></button>`).join('');
    const after = done ? ui.feedback(l.explain, true, 'lesson-' + l.id)
      : pick !== undefined ? ui.feedback(l.tip + ' Inténtalo otra vez.', false, 'lesson-' + l.id)
      : A.tip[l.id] ? `<div data-fx="lessontip-${l.id}">${say('cucho', 'curioso', l.tip)}</div>`
      : btn('Pista de Cucho', { action: 'lessontip', arg: l.id, cls: 'btn btn--quiet btn--small', icon: 'paw-print' });
    return `<section class="lesson ${done ? 'is-done' : ''}"><header class="lesson__head"><h3><span class="lesson__n">${i + 1}</span>${l.title}</h3><span class="tag ${done ? 'tag--good' : ''}">${done ? icon('check') + 'Superado' : l.skill}</span></header><p>${l.intro}</p>${FIGURES[l.figure]?.(done) || ''}<div class="stack">${opts}</div>${after}</section>`;
  };
  const ficha = (l) => {
    const i = lessons.indexOf(l), done = !!A.done[l.id], on = l.id === openId;
    return `<button type="button" class="acard${done ? ' is-done' : ''}${on ? ' is-on' : ''}" data-action="lessonOpen" data-arg="${l.id}"${on ? ' aria-current="true"' : ''}><span class="acard__n">${i + 1}</span><span>${l.title}</span>${done ? `<span class="acard__ok">${icon('check')}</span>` : ''}</button>`;
  };
  const placeholder = nextL ? `<div class="ac-next"><span class="acard__n">${lessons.indexOf(nextL) + 1}</span><span class="ac-next__t">${nextL.title}</span><span class="ac-next__lbl">${icon('lock-simple')}Siguiente entrenamiento</span></div>` : '';
  return sceneHead(`Entrenamiento ·&nbsp;Caso&nbsp;${mission.number}`, ac.sub, { src: './assets/scenes/academia.webp', w: 1376, h: 768, alt: 'Emilia sonríe apoyada en su mesa, rodeada de mapas, con Cucho a su lado' }, 'La guarida de Emilia')
    + sobre
    + `<p class="lead">Para prepararte para esta misión puedes practicar aquí: son ${lessons.length} entrenamientos cortos y no restan puntos. Cuando quieras, empieza la misión.</p>`
    + actionsRow([{ label: M.started ? 'Volver a la misión' : 'Ir directo a la misión', go: dest }])
    + say('cucho', 'jugueton', ac.say)
    + `<div class="meter"><span>Entrenamientos superados</span><strong>${count}/${lessons.length}</strong></div>${ui.bar('academy', count / lessons.length, 'Entrenamientos superados')}`
    + `<div class="ac-cards" role="group" aria-label="Entrenamientos del caso">${lessons.map(ficha).join('')}</div>`
    + (openL ? `<div class="ac-carousel" data-fx="ac-swap">${card(openL, lessons.indexOf(openL))}</div>` : '')
    + placeholder
    + (count === lessons.length ? `<section class="credential" data-fx="credential"><img src="${ui.face('emi', 'feliz')}" alt="" width="72" height="82"><div><h3>¡Investigadora preparada!</h3><p>Emilia y Cucho ya tienen las herramientas para comenzar. Aplica lo aprendido en el caso real.</p></div></section>` : '')
    + actionsRow([{ label: count === lessons.length ? (M.started ? 'Volver a la misión' : 'Comenzar la misión') : 'Ir a la misión sin terminar', go: dest, primary: true }]);
}

function studyView() {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const inCase = G.opened[mission.id] && !G.completed[mission.id];
  const tag = (id) => { const e = getMission(id); return e ? `<span class="tag">Caso ${e.number}</span>` : ''; };
  return sceneHead('Biblioteca de conocimientos', 'Todo lo aprendido en la temporada. No hay preguntas de memoria obligatorias: consulta estas herramientas cuando las necesites.', { src: './assets/scenes/estudio.webp', w: 1376, h: 768, alt: 'Sala de la biblioteca con estanterías, un reloj de pared y una vitrina' }, 'La biblioteca del reloj')
    + `<div class="study">${studyAll().map((s) => `<article class="study__item">${s.caseId ? tag(s.caseId) : ''}<h3>${s.title}</h3><p>${s.text}</p>${s.alphabet ? `<div class="abc-table">${abc.map((c, i) => `<span><strong>${c}</strong>${i + 1}</span>`).join('')}</div>` : ''}</article>`).join('')}</div>`
    + actionsRow([...(inCase ? [{ label: `Volver al Caso ${mission.number}`, go: (M.started && mission.next(ctx)?.scene) || 'academia', primary: true }] : []), { label: 'Volver a la Guarida', go: 'inicio', primary: !inCase }]);
}

function progressView() {
  const cases = seasonCases(), x = totalXP(), A = G.academy;
  const last = cases[cases.length - 1], happy = last && G.completed[last.e.id];
  const caseBlock = ({ e, def, st }) => {
    const lessons = academyFor(e.id).lessons, trained = lessons.filter((l) => A.done[l.id]).length, solved = !!G.completed[e.id];
    return `<section class="pcase"><header class="pcase__head"><h3>Caso ${e.number} · ${def.title}</h3><span class="tag ${solved ? 'tag--good' : ''}">${solved ? icon('check') + 'Resuelto' : 'En curso'}</span></header>
      <p class="small">${caseXP(def, st)} XP de ${def.maxXP} · Entrenamiento ${trained}/${lessons.length}</p>
      <div class="skills">${Object.entries(def.skills).map(([k, t]) => { const v = caseSkillXP(def, st, k), mx = caseSkillMax(def, k); return `<div class="skill"><div class="meter"><span>${t}</span><strong>${v} XP</strong></div>${ui.bar(`skill-${e.id}-${k}`, mx ? v / mx : 0, t)}</div>`; }).join('')}</div>
      ${def.evidence ? `<div class="pcase__foot">${btn('Reiniciar este caso', { action: 'reset', arg: e.id, cls: 'btn btn--danger btn--small', icon: 'arrow-counter-clockwise' })}</div>` : ''}</section>`;
  };
  return sceneHead('Mi progreso', 'Los puntos reflejan las actividades practicadas, no la inteligencia ni una calificación escolar.')
    + seasonCard(false)
    + `<section class="profile">${happy
      ? '<figure class="avatar"><img src="./assets/cast/avatar-lologramos.webp" alt="Emilia celebra con la llave en alto y Cucho levanta la pata" width="320" height="320"><figcaption>«¡Lo logramos!»</figcaption></figure>'
      : '<figure class="avatar"><img src="./assets/cast/avatar-norendire.webp" alt="Emilia aprieta el puño con determinación junto a Cucho" width="320" height="320"><figcaption>«¡No me rendiré!»</figcaption></figure>'}<div class="profile__body">
      <h3>Agente Emilia Miranda · Nivel ${level(x)}</h3><p>${x} XP en toda la temporada.</p>
      ${G.powers?.intuicion ? `<p class="charges">${icon('sparkle')} Poder: Intuición · cargas <strong>${charges()}/3</strong></p><p class="small">Las cargas se ganan en los Desafíos rápidos.</p>` : `<p class="small">${icon('lock-simple')} Poder por descubrir: resuelve el Caso 01.</p>`}</div></section>`
    + (cases.length ? cases.map(caseBlock).join('') : '<p class="muted">Abre el primer sobre de tu escritorio para empezar a sumar progreso.</p>')
    + `<section class="plain"><h3>Para acompañar en familia</h3><p>Pregunten juntos: ¿qué pista cambió tu primera hipótesis? ¿Cómo distinguirías una opinión de una evidencia? Dibujen una cuadrícula y escondan un objeto con instrucciones de orientación.</p><p class="small">Sin comparaciones entre niños, sin presión por el tiempo y sin penalización por pedir ayuda.</p></section>`
    + actionsRow([{ label: 'Volver a la Guarida', go: 'inicio' }]);
}

function renderView(v) {
  if (v === 'inicio') return guarida();
  if (v === 'academia') return academyView();
  if (v === 'estudio') return studyView();
  if (v === 'progreso') return progressView();
  if (v === 'prologo') return prologueView();
  if (v === 'desafios') return desafiosView();
  if (v === 'gato') return gatoView();
  if (v === 'duelo') return dueloView();
  if (v === 'radar') return radarView();
  if (FLASH_VIEW[v]) return flashView();
  const sc = sceneById(v);
  return sc ? sceneView(sc) : guarida();
}

// ---------- Barra superior, pestañas, panel lateral, cuaderno ----------
function renderTop() {
  const x = totalXP(), fmt = (n) => `${n} XP`;
  if (lastXP !== null && x > lastXP) { fx.countUp($('xpVal'), lastXP, x, fmt); fx.bump($('xpBtn')); } else $('xpVal').textContent = fmt(x);
  lastXP = x;
  $('lvl').textContent = 'Nivel ' + level(x);
  $('xpBtn').setAttribute('aria-label', `${x} XP, nivel ${level(x)}. Ver mi progreso`);
  $('nbCount').textContent = M.evidence.length;
  $('nbBtn').setAttribute('aria-label', `Cuaderno de evidencias, ${M.evidence.length} de ${Object.keys(mission.evidence).length}`);
  const sb = $('soundBtn');
  sb.innerHTML = icon(G.sound ? 'speaker-high' : 'speaker-slash');
  sb.setAttribute('aria-label', G.sound ? 'Silenciar sonidos' : 'Activar sonidos');
  sb.setAttribute('aria-pressed', String(!G.sound));
  const st = $('soundToggle');
  if (st) { st.setAttribute('aria-checked', String(G.sound)); st.querySelector('.switch__state').textContent = G.sound ? 'Activado' : 'Silenciado'; }
}

// Barra superior: la Guarida siempre; con el sobre abierto, la ruta del caso (pasos hechos, actual y bloqueados).
function renderNav(v) {
  const nav = $('nav');
  if (v === 'prologo') { nav.innerHTML = ''; return; }
  const homeOn = v === 'inicio' || v === 'relampago';
  const home = `<button type="button" class="tab tab--home ${homeOn ? 'is-active' : ''}" data-action="go" data-arg="inicio" ${homeOn ? 'aria-current="page"' : ''}>${icon('house-line')}<span>Guarida</span></button>`;
  if (isAgency(v)) {
    const tab = (id, t, ic, on) => `<button type="button" class="tab ${on ? 'is-active' : ''}" data-action="go" data-arg="${id}" ${on ? 'aria-current="page"' : ''}>${icon(ic)}<span>${t}</span></button>`;
    nav.innerHTML = tab('inicio', 'Guarida', 'house-line', v === 'inicio' || v === 'duelo') + tab('desafios', 'Desafíos rápidos', 'sparkle', ['desafios', 'gato', 'relampago', 'relampago02', 'radar'].includes(v)) + tab('progreso', 'Mi progreso', 'trophy', v === 'progreso') + tab('estudio', 'Biblioteca', 'books', v === 'estudio');
    return;
  }
  const next = M.started ? mission.next(ctx) : null;
  const cur = G.completed[mission.id] ? mission.scenes.length : !M.started ? 0 : next ? mission.scenes.findIndex((s) => s.id === next.scene) : mission.scenes.length;
  const trained = academyFor(mission.id).lessons.every((l) => G.academy.done[l.id]);
  const steps = [{ id: 'academia', t: 'Entrenamiento', ic: 'graduation-cap', st: trained ? 'done' : 'open' },
    ...mission.scenes.map((sc, i) => ({ id: sc.id, t: sc.tab, ic: sc.icon, st: i < cur ? 'done' : i === cur ? 'current' : 'locked' }))];
  nav.innerHTML = home + `<span class="nav__case">Caso ${mission.number}</span>` + steps.map((s) => {
    if (s.st === 'locked') return `<span class="tab route__step is-locked" aria-disabled="true" aria-label="${esc(s.t)}, bloqueado">${icon('lock-simple')}<span>${s.t}</span></span>`;
    const on = v === s.id;
    const label = `${s.t}${s.st === 'done' ? ', completado' : s.st === 'current' && !on ? ', acción pendiente' : ''}`;
    return `<button type="button" class="tab route__step ${on ? 'is-active' : ''} ${s.st === 'done' ? 'is-done' : ''}" data-action="go" data-arg="${s.id}" ${on ? 'aria-current="page"' : ''} aria-label="${esc(label)}">${icon(s.st === 'done' && !on ? 'check' : s.ic)}<span>${s.t}</span>${s.st === 'current' && !on ? '<span class="tab__dot" aria-hidden="true"></span>' : ''}</button>`;
  }).join('');
  if (v !== lastView) {
    const act = nav.querySelector('.is-active');
    if (act && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: act.offsetLeft - nav.clientWidth / 2 + act.offsetWidth / 2, behavior: lastView && !fx.reduced() ? 'smooth' : 'auto' });
  }
}

function nextBox(v, compact = false) {
  const next = mission.next(ctx);
  if (!next) return `<div class="next next--done">${icon('trophy')}<p>¡Expediente completo! Revisa tu progreso.</p></div>`;
  const sc = sceneById(next.scene);
  return `<div class="next"><span class="next__label">${icon('compass')}Siguiente paso</span><p>${next.text}</p>${next.scene !== v ? btn(`Ir a ${sc.tab}`, { action: 'go', arg: next.scene, cls: `btn btn--primary btn--small${compact ? ' js-close' : ''}`, trail: 'arrow-right' }) : ''}</div>`;
}

function agencySide(v) {
  const cases = seasonCases(), done = CASE_IDS.filter((id) => G.completed[id]).length;
  const ev = cases.reduce((n, c) => n + c.st.evidence.length, 0);
  return `<section class="card">
      <div class="card__head"><h3>Agencia 005</h3><span class="tag">Nivel ${level(totalXP())}</span></div>
      <div class="meter"><span>Casos resueltos</span><strong>${done}/${CASE_IDS.length}</strong></div>${ui.bar('side-season', done / CASE_IDS.length, 'Casos resueltos')}
      <div class="stack">${btn(`Cuaderno de Emilia · ${ev} pruebas`, { action: 'notebook', cls: 'btn btn--primary', icon: 'book-open-text' })}${btn('Biblioteca de conocimientos', { action: 'go', arg: 'estudio', icon: 'books' })}${btn('Mi progreso', { action: 'go', arg: 'progreso', icon: 'trophy' })}</div>
    </section>
    ${v === 'desafios' ? '' : `<section class="card card--games">
      <div class="card__head"><h3>Desafíos rápidos</h3><span class="tag">${icon('sparkle')}${charges()}/3</span></div>
      <p class="small">Gana cargas de Intuición para usarlas en los casos.</p>
      <div class="chals chals--side">${challenges().map(challengeCard).join('')}</div>
    </section>`}`;
}

function renderSide(v) {
  if (isAgency(v)) return agencySide(v);
  const tasks = mission.tasks.map((t) => [t.label, t.done(ctx)]), done = tasks.filter((t) => t[1]).length;
  const inMission = !!sceneById(v);
  let coach = G.coach, answer = '';
  if (coach === 'hint') answer = mission.generalHint(ctx);
  else if (coach && coach[0] === 'c' && !inMission) answer = generalCoach.prompts[Number(coach.slice(1))]?.[1];
  return `<section class="card">
      <div class="card__head"><h3>Expediente ${mission.number}</h3><span class="tag ${G.completed[mission.id] ? 'tag--good' : ''}">${G.completed[mission.id] ? 'Resuelto' : 'En curso'}</span></div>
      ${M.started ? nextBox(v) : ''}
      <div class="meter"><span>Etapas completadas</span><strong>${done}/${tasks.length}</strong></div>${ui.bar('side-tasks', done / tasks.length, 'Etapas completadas')}
      <ul class="checklist">${tasks.map(([t, d]) => `<li class="${d ? 'is-done' : ''}">${icon(d ? 'check' : 'circle')}<span>${t}</span></li>`).join('')}</ul>
      <div class="stack">${btn(`Cuaderno de Emilia · ${M.evidence.length}/${Object.keys(mission.evidence).length}`, { action: 'notebook', cls: 'btn btn--primary', icon: 'book-open-text' })}${btn('Biblioteca de conocimientos', { action: 'go', arg: 'estudio', icon: 'books' })}${btn('Mi progreso', { action: 'go', arg: 'progreso', icon: 'trophy' })}</div>
    </section>
    <section class="card card--cucho">
      <div class="help__head"><img class="help__face" src="${ui.face('cucho', 'dormilon')}" alt="" width="44" height="44"><p><strong>Cucho</strong> Tu compañero curioso. Sus pistas no restan puntos.</p></div>
      <div class="chips">${btn('Consejo de Cucho', { action: 'generalhint', cls: `chip chip--hint ${coach === 'hint' ? 'is-on' : ''}`, icon: 'paw-print' })}${inMission ? '' : generalCoach.prompts.map(([q], i) => `<button type="button" class="chip ${coach === 'c' + i ? 'is-on' : ''}" data-action="gcoach" data-arg="${i}">${q}</button>`).join('')}</div>
      ${answer ? `<div data-fx="gcoach">${say('cucho', 'jugueton', answer)}</div>` : ''}
    </section>`;
}

function notebookSeason() {
  const cases = seasonCases();
  if (!cases.length) return '<p class="muted">Tu cuaderno está vacío. Abre el primer sobre de tu escritorio para empezar.</p>';
  return cases.map(({ e, def, st }) => {
    const ids = Object.keys(def.evidence), wits = Object.keys(def.witnesses || {});
    const has = (id) => st.evidence.includes(id);
    return `<section class="nbcase"><h3>Caso ${e.number} · ${def.title} <span class="count">${st.evidence.length}/${ids.length}</span></h3>
      <div class="evgrid">${ids.map((id) => ui.evidenceCard(id, def.evidence[id], { found: has(id) })).join('')}</div>
      ${wits.length ? `<h4>Testimonios <span class="count">${st.talks.length}/${wits.length}</span></h4>${st.talks.length ? st.talks.map((k) => { const w = def.witnesses[k]; return `<div class="nbq">${ui.monogram(w.name, w.tint)}<div><strong>${w.name} · ${w.role}</strong><p>${w.text}</p></div></div>`; }).join('') : '<p class="muted">Sin testimonios todavía.</p>'}` : ''}</section>`;
  }).join('');
}

function notebookBody() {
  if (isAgency(currentView())) return notebookSeason();
  const ids = Object.keys(mission.evidence);
  const looks = Object.values(mission.puzzles).filter((p) => p.spots).flatMap((p) => p.spots.filter((s) => !s.evidence && M.seen.includes(s.id)));
  return `${M.started ? nextBox(currentView(), true) : ''}
    <section><h3>Evidencias <span class="count">${M.evidence.length}/${ids.length}</span></h3><div class="evgrid">${ids.map((id) => ui.evidenceCard(id, mission.evidence[id], { found: ctx.has(id) })).join('')}</div></section>
    <section><h3>Testimonios <span class="count">${M.talks.length}/${Object.keys(mission.witnesses).length}</span></h3>${M.talks.length ? M.talks.map((k) => { const w = mission.witnesses[k]; return `<div class="nbq">${ui.monogram(w.name, w.tint)}<div><strong>${w.name} · ${w.role}</strong><p>${w.text}</p></div></div>`; }).join('') : '<p class="muted">Todavía no has hablado con los testigos.</p>'}</section>
    ${looks.length ? `<section><h3>Observaciones</h3>${looks.map((s) => `<p class="nbobs">${icon('eye')}<span>${s.say}</span></p>`).join('')}</section>` : ''}`;
}

// ---------- Pintado ----------
function focusKey() {
  const a = document.activeElement;
  if (!a || a === document.body) return null;
  if (a.dataset && a.dataset.action) return `[data-action="${a.dataset.action}"]${a.dataset.arg != null ? `[data-arg="${CSS.escape(a.dataset.arg)}"]` : ''}`;
  if (a.id) return '#' + CSS.escape(a.id);
  return null;
}

function render() {
  const key = focusKey();
  const v = currentView();
  document.body.classList.toggle('is-prologue', v === 'prologo');
  renderTop();
  renderNav(v);
  $('main').innerHTML = `<div class="view" data-fx="view">${renderView(v)}</div>`;
  $('side').innerHTML = renderSide(v);
  if ($('notebook').open) $('nbBody').innerHTML = notebookBody();
  document.querySelectorAll('#main [data-puzzle][data-mount]').forEach((el) => {
    const id = el.dataset.puzzle, mod = PUZZLES[el.dataset.kind];
    if (mod.mount) mod.mount(ctx, mission.puzzles[id], pstate(id, el.dataset.kind), el);
  });
  if (v === 'gato') { const r = document.querySelector('#main [data-gato-root]'); if (r) gato.mount(r, gatoApi); }
  if (v === 'duelo') { const r = document.querySelector('#main [data-radar-root]'); if (r) radar.mount(r, duelApi, { fresh: lastView !== 'duelo' }); }
  if (v === 'radar') { const r = document.querySelector('#main [data-radar-root]'); if (r) radar.mount(r, quickApi, { fresh: lastView !== 'radar', size: G.radarSize || 'medio' }); }
  if (FLASH_VIEW[v]) { const r = document.querySelector('#main [data-flash]'); if (r) runner.mount(r, flashFor(v), runnerApi, { fresh: lastView !== v }); }
  fx.afterRender();
  schedulePrologue(v);
  lastView = v;
  if (key) { const el = document.querySelector(key); if (el && el !== document.activeElement && !el.disabled) el.focus({ preventScroll: true }); }
}

// ---------- Diálogos ----------
function openDialog(id) {
  const d = $(id);
  if (!d || d.open) return;
  if (id === 'notebook') $('nbBody').innerHTML = notebookBody();
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  sfx.open();
}
function closeDialog(d) {
  if (!d || !d.open) return;
  if (fx.reduced()) { d.close(); return; }
  d.classList.add('is-closing');
  setTimeout(() => { d.classList.remove('is-closing'); d.close(); }, 170);
}
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(d); });
  d.addEventListener('click', (e) => { if (e.target === d) closeDialog(d); });
});

// ---------- Acciones ----------
const CORE = {
  go: (v, el) => { if (el.classList.contains('js-close')) closeDialog(el.closest('dialog')); sfx.tap(); go(v); },
  start: () => { M.started = true; G.view = 'inicio'; fx.mark('briefing'); sfx.open(); update('Comienza la misión: lee el aviso.'); },
  mission: (id) => switchMission(id),
  radarsize: (k) => { G.radarSize = k; sfx.tap(); save(); render(); const r = document.querySelector('#main [data-radar-root]'); if (r) radar.mount(r, quickApi, { fresh: true, size: k }); },
  prolog: (arg) => {
    const P = prologue.panels;
    prolStep = arg === 'skip' ? P.length : arg === 'replay' ? 0 : Math.min(prolStep + 1, P.length);
    sfx.tap(); render(); window.scrollTo({ top: 0 });
    const p = P[prolStep]; announce(p ? p.text : 'Videollamada de papá');
  },
  prologue: () => { prolStep = 0; G.view = 'prologo'; sfx.tap(); update('Prólogo'); window.scrollTo({ top: 0 }); },
  accept: () => { G.prologue = true; G.view = 'inicio'; prolStep = 0; sfx.open(); fx.mark('view'); update('Misión aceptada. En tu escritorio te espera el primer sobre.'); window.scrollTo({ top: 0 }); },
  // Abrir un sobre: lleva al Entrenamiento la primera vez; después, a la etapa pendiente o al informe.
  sobre: (id, el) => {
    const e = getMission(id), st = sobreState(id);
    if (!e || !e.ready || st === 'locked' || st === 'soon') return;
    const card = el.closest('[data-sobre]');
    if (card?.classList.contains('is-opening')) return;
    if (id !== mission.id) { save(); entry = e; mission = e.def; G.mission = id; M = store.loadMission(mission, G); if (mission.migrateRuta) mission.migrateRuta(M); }
    const dest = st === 'done' ? mission.scenes[mission.scenes.length - 1].id
      : st === 'new' || !M.started ? 'academia' : (mission.next(ctx)?.scene || mission.scenes[0].id);
    G.opened[id] = true;
    if (st !== 'new' || !card || fx.reduced()) { sfx.tap(); go(dest); return; }
    sfx.open(); card.classList.add('is-opening');
    setTimeout(() => { const img = card.querySelector('.sobre__art > img'); if (img) img.src = './assets/items/sobre-abierto.webp'; }, 380);
    setTimeout(() => { go(dest); fx.toast({ title: `${nodeLabel(id)}: sobre abierto`, icon: icon('map-trifold') }); }, 1050);
  },
  notebook: () => openDialog('notebook'),
  settings: () => openDialog('settings'),
  sheet: () => openDialog('sheet'),
  close: (a, el) => closeDialog(el.closest('dialog')),
  zoom: (src, el) => { $('lbImg').style.maxWidth = el.dataset.w ? Math.max(480, el.dataset.w * 3) + 'px' : ''; $('lbImg').src = src; $('lbImg').alt = el.dataset.alt || ''; $('lbCap').textContent = el.dataset.caption || ''; openDialog('lightbox'); },
  sound: () => { G.sound = !G.sound; setSound(G.sound); save(); renderTop(); if (G.sound) sfx.tap(); announce(G.sound ? 'Sonido activado' : 'Sonido silenciado'); },
  reset: (arg) => {
    const target = (arg && getMission(arg)?.ready ? getMission(arg) : null) || entry;
    if (!confirm(`¿Reiniciar el Caso ${target.def.number} (${target.def.title})? Se borrará su progreso en este navegador. La Academia se conserva.`)) return;
    store.clearMission(target.id, target.def.legacyKey);
    if (target.id === mission.id) { M = store.freshMission(); G.view = 'inicio'; G.coach = null; }
    delete G.xp[target.id]; delete G.completed[target.id]; delete G.opened[target.id]; lastXP = null;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    update(`Caso ${target.def.number} reiniciado.`); window.scrollTo(0, 0);
  },
  collect: (id, el) => find(id, el),
  talk: (id) => talk(id),
  hint: (id) => {
    const cfg = mission.puzzles[id];
    M.hints[id] = Math.min((M.hints[id] || 0) + 1, cfg.hints.length); M.tutor[id] = 'h';
    fx.mark('help-' + id); sfx.tap(); update(cfg.hints[M.hints[id] - 1]);
  },
  coach: (arg) => {
    const [id, i] = arg.split(':'); M.tutor[id] = 'c' + i;
    fx.mark('help-' + id); sfx.tap(); update(mission.puzzles[id].coach.prompts[Number(i)][1]);
  },
  generalhint: () => { G.coach = G.coach === 'hint' ? null : 'hint'; fx.mark('gcoach'); sfx.tap(); update(G.coach ? mission.generalHint(ctx) : ''); },
  gcoach: (i) => { G.coach = 'c' + i; fx.mark('gcoach'); sfx.tap(); update(generalCoach.prompts[Number(i)][1]); },
  lessonOpen: (id) => {
    const l = allLessons.find((x) => x.id === id);
    if (!l) return;
    G.academy.view = id; fx.mark('ac-swap'); sfx.tap(); update('');
  },
  lesson: (arg) => {
    const [id, j] = arg.split(':'); const l = allLessons.find((x) => x.id === id), A = G.academy;
    if (!l || A.done[id]) return;
    A.pick[id] = Number(j); fx.mark('lesson-' + id);
    if (Number(j) === l.correct) { A.done[id] = true; delete A.view; fx.mark('ac-swap'); sfx.solve(); update(l.explain); fx.toast({ title: `Entrenamiento superado: ${l.title}`, icon: icon('graduation-cap') }); }
    else { sfx.soft(); update(l.tip); }
  },
  lessontip: (id) => { G.academy.tip[id] = true; fx.mark('lessontip-' + id); sfx.tap(); update(allLessons.find((l) => l.id === id)?.tip); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action, arg = el.dataset.arg;
  if (action.includes('.')) {
    const [kind, verb] = action.split('.');
    const host = el.closest('[data-puzzle]'), mod = PUZZLES[kind];
    if (!host || !mod?.actions?.[verb]) return;
    const id = host.dataset.puzzle;
    mod.actions[verb](ctx, arg, el, mission.puzzles[id], pstate(id, kind), id);
    return;
  }
  CORE[action]?.(arg, el);
});

document.documentElement.classList.add('js');
render();

// Gancho de humo E2E (solo con ?debug en la URL): acceso de lectura al estado del juego.
if (new URLSearchParams(location.search).has('debug')) {
  window.__a005runner = {
    get M() { return M; },
    get G() { return G; },
    render: () => render(),
  };
}
