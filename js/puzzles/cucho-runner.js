// Persecuciones de Cucho («¡Atrapa el plano!», …) · Minijuego de carrera lateral en <canvas>.
// Cucho persigue una carta que vuela con el viento. Saltar (doble salto), agacharse,
// esquivar libros, charcos y banderines, comer galletas doradas y atrapar la carta.
//
// El mundo mide 360 unidades de alto; el ancho depende de la pantalla. Todo se dibuja
// por código (sin imágenes) para que la animación sea fluida a 60 FPS.
import { face, icon } from '../core/ui.js';

const H = 360, GROUND = 296, GRAV = 2600, JUMP_V = -900, DJUMP_V = -780;
const LENS_RELEASE = 0.7;
const C = {
  fur: '#1b2c27', furHi: '#2e4840', white: '#f7f1e3', pink: '#e8a1a1', nose: '#e2808f', eye: '#cddb4f', pupil: '#121c18',
  gold: '#e8b85d', goldHi: '#fff1c4', paper: '#f6ead0', ink: '#5b4527',
};
const BOOKS = ['#c9533b', '#2f7d6f', '#e2b04f', '#5d86a8', '#d98f4e', '#7a9a6b', '#a8473a'];
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

let game = null;

// ---------- Plantilla ----------
function render(data) {
  const lives = Array.from({ length: data.tuning.lives }, () => `<span class="runner__life">${icon('paw-print')}</span>`).join('');
  return `<div class="runner" data-runner-root>
    <div class="runner__hud">
      <div class="runner__lives" aria-label="Vidas">${lives}</div>
      <div class="runner__jar" aria-label="Galletas para recuperar una vida: 0 de 3">${'<span></span>'.repeat(3)}</div>
      <div class="runner__track" role="progressbar" aria-label="${data.lensCatch ? 'Distancia hasta el cuervo' : 'Distancia hasta la carta'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="runner__fill"></div><span class="runner__goal">${icon(data.lensCatch ? 'circle' : 'map-trifold')}</span></div>
      <strong class="runner__pct">0 %</strong>
    </div>
    <div class="runner__stage">
      <canvas class="runner__canvas" role="img" aria-label="${data.lensCatch ? 'Cucho persigue al cuervo que lleva el lente ámbar' : 'Cucho corre detrás de la carta que se lleva el viento'}"></canvas>
      ${data.lensCatch ? '<p class="runner__catch-hint" aria-hidden="true" hidden></p>' : ''}
      <div class="runner__overlay" data-overlay></div>
    </div>
    <div class="runner__pad">
      <button type="button" class="runner__btn" data-runner="jump">${icon('arrow-up')}<span>Saltar</span></button>
      <button type="button" class="runner__btn" data-runner="slide">${icon('arrow-down')}<span>Agacharse</span></button>
    </div>
    <ul class="runner__howto runner__howto--out">${data.howto.map(([ic, t, x]) => `<li>${icon(ic)}<span><strong>${t}.</strong> ${x}</span></li>`).join('')}</ul>
    <p class="small runner__keys">Teclado: Espacio o flecha arriba para saltar (dos veces para doble salto) y flecha abajo para agacharse. P para pausar.</p>
  </div>`;
}

// Usa el tejado original y disimula la unión en una franja estrecha, conservando el alfa del cielo.
function unmirroredLoop(img) {
  const original = Math.floor(img.width / 2), overlap = Math.round(original * 0.09);
  const width = original - overlap, height = img.height;
  const tile = document.createElement('canvas'), edge = document.createElement('canvas');
  tile.width = width; tile.height = edge.height = height; edge.width = overlap;
  const g = tile.getContext('2d'), e = edge.getContext('2d');
  g.drawImage(img, overlap, 0, width, height, 0, 0, width, height);
  e.drawImage(img, 0, 0, overlap, height, 0, 0, overlap, height);
  const ramp = g.createLinearGradient(0, 0, overlap, 0);
  ramp.addColorStop(0, 'transparent'); ramp.addColorStop(1, 'black');
  e.globalCompositeOperation = 'destination-in'; e.fillStyle = ramp; e.fillRect(0, 0, overlap, height);
  g.save(); g.translate(width - overlap, 0);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = ramp; g.fillRect(0, 0, overlap, height);
  g.globalCompositeOperation = 'lighter'; g.drawImage(edge, 0, 0); g.restore();
  return tile;
}

// ---------- Capas de fondo (se pintan una vez y se repiten) ----------
function makeLayer(scale, width, draw) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(width * scale); cv.height = Math.ceil(H * scale);
  const g = cv.getContext('2d'); g.scale(scale, scale); draw(g, width);
  return { cv, width };
}
function drawCity(g, w) {
  let x = 0, i = 0;
  while (x < w) {
    const bw = 50 + ((i * 37) % 60), bh = 70 + ((i * 53) % 120), top = GROUND - 30 - bh;
    g.fillStyle = 'rgba(28,66,66,0.55)';
    g.fillRect(x, top, bw, bh + 30);
    if (i % 4 === 1) { g.beginPath(); g.moveTo(x - 4, top); g.lineTo(x + bw / 2, top - 26); g.lineTo(x + bw + 4, top); g.fill(); }
    g.fillStyle = 'rgba(255,214,140,0.55)';
    for (let wy = top + 12; wy < GROUND - 40; wy += 20) for (let wx = x + 8; wx < x + bw - 8; wx += 14) if (((wx * 7 + wy * 3 + i) % 5) === 0) g.fillRect(wx, wy, 5, 7);
    x += bw + 6; i++;
  }
  // Torre del reloj
  const tx = w * 0.62;
  g.fillStyle = 'rgba(22,56,56,0.7)'; g.fillRect(tx, GROUND - 250, 54, 230);
  g.beginPath(); g.moveTo(tx - 8, GROUND - 250); g.lineTo(tx + 27, GROUND - 292); g.lineTo(tx + 62, GROUND - 250); g.fill();
  g.fillStyle = 'rgba(255,226,160,0.85)'; g.beginPath(); g.arc(tx + 27, GROUND - 214, 15, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(22,56,56,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(tx + 27, GROUND - 214); g.lineTo(tx + 27, GROUND - 225); g.moveTo(tx + 27, GROUND - 214); g.lineTo(tx + 34, GROUND - 210); g.stroke();
}
function drawGarden(g, w) {
  for (let x = 30; x < w; x += 190) {
    // Árbol
    g.fillStyle = '#284f45'; g.fillRect(x + 22, GROUND - 92, 10, 70);
    g.fillStyle = '#1f453c';
    [[27, -118, 38], [4, -100, 28], [52, -98, 30], [28, -146, 26]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx, GROUND + dy, r, 0, Math.PI * 2); g.fill(); });
    // Farol con luz cálida
    const lx = x + 120;
    const glow = g.createRadialGradient(lx, GROUND - 128, 2, lx, GROUND - 128, 46);
    glow.addColorStop(0, 'rgba(255,214,140,0.65)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lx, GROUND - 128, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#16302c'; g.fillRect(lx - 2.5, GROUND - 120, 5, 100); g.fillRect(lx - 9, GROUND - 26, 18, 6);
    g.fillStyle = '#ffd98a'; g.fillRect(lx - 7, GROUND - 140, 14, 18);
    g.fillStyle = '#16302c'; g.fillRect(lx - 10, GROUND - 144, 20, 5);
    // Seto
    g.fillStyle = '#2c5a4b';
    for (let hx = x - 30; hx < x + 160; hx += 22) { g.beginPath(); g.arc(hx, GROUND - 22, 16, Math.PI, 0); g.fill(); }
  }
}

// ---------- Cucho ----------
function leg(g, x, y, ang, len, near) {
  const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
  g.strokeStyle = near ? C.fur : '#101c19'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
  g.fillStyle = near ? C.white : '#d9d1bf'; g.beginPath(); g.ellipse(ex + 2, ey, 5, 3.6, 0, 0, Math.PI * 2); g.fill();
}
function drawCat(g, x, y, s) {
  // s: { pose: run|jump|slide|catch|idle, phase, vy, t, blink }
  g.save();
  g.translate(x, y);
  if (s.pose === 'slide') g.scale(1.18, 0.6);
  if (s.pose === 'jump') g.rotate(clamp(s.vy / 2600, -0.28, 0.32));
  if (s.pose === 'catch') g.rotate(-0.75);
  const run = s.pose === 'run', air = s.pose === 'jump' || s.pose === 'catch';
  const p = s.phase, bob = run ? -Math.abs(Math.sin(p)) * 3 : s.pose === 'idle' ? Math.sin(s.t * 2) * 1.2 : 0;
  const A = run ? 0.95 : 0.25;
  const legA = (o) => (air ? null : Math.sin(p + o) * A);
  // Cola
  const tw = Math.sin(s.t * 6) * 5;
  g.strokeStyle = C.fur; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-28, -30 + bob); g.bezierCurveTo(-44, -36, -52, -50 + tw, -66, -44 + tw); g.stroke();
  g.strokeStyle = C.white; g.lineWidth = 7.5; g.beginPath(); g.moveTo(-60, -46 + tw); g.lineTo(-67, -44 + tw); g.stroke();
  // Patas lejanas
  if (air) { leg(g, -18, -20 + bob, 1.0, 19, false); leg(g, 18, -20 + bob, -1.0, 19, false); }
  else { leg(g, -18, -20 + bob, legA(Math.PI), 19, false); leg(g, 18, -20 + bob, legA(0.6), 19, false); }
  // Cuerpo
  g.fillStyle = C.fur; g.beginPath(); g.ellipse(-2, -28 + bob, 31, 14.5, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(160,170,90,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(-2, -29 + bob, 29, 12.5, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  g.fillStyle = C.white; g.beginPath(); g.ellipse(17, -22 + bob, 11, 8.5, -0.3, 0, Math.PI * 2); g.fill();
  // Patas cercanas
  if (air) { leg(g, -14, -20 + bob, s.pose === 'catch' ? 0.4 : 1.25, 19, true); leg(g, 22, -22 + bob, s.pose === 'catch' ? -2.6 : -1.25, 19, true); }
  else { leg(g, -14, -20 + bob, legA(0), 19, true); leg(g, 22, -20 + bob, legA(Math.PI + 0.6), 19, true); }
  // Cabeza
  const hx = 31, hy = -40 + bob;
  g.fillStyle = C.fur;
  g.beginPath(); g.moveTo(hx - 12, hy - 7); g.lineTo(hx - 8, hy - 25); g.lineTo(hx + 1, hy - 11); g.fill();
  g.beginPath(); g.moveTo(hx + 2, hy - 11); g.lineTo(hx + 11, hy - 25); g.lineTo(hx + 13, hy - 6); g.fill();
  g.fillStyle = C.pink;
  g.beginPath(); g.moveTo(hx - 9.5, hy - 9); g.lineTo(hx - 7.5, hy - 20); g.lineTo(hx - 2, hy - 11); g.fill();
  g.beginPath(); g.moveTo(hx + 4, hy - 11); g.lineTo(hx + 10, hy - 20); g.lineTo(hx + 11, hy - 8); g.fill();
  g.fillStyle = C.fur; g.beginPath(); g.arc(hx, hy, 14.5, 0, Math.PI * 2); g.fill();
  // Máscara blanca de esmoquin
  g.fillStyle = C.white;
  g.beginPath(); g.moveTo(hx + 4, hy - 6); g.quadraticCurveTo(hx + 8, hy + 2, hx + 16, hy + 3); g.quadraticCurveTo(hx + 10, hy + 13, hx - 1, hy + 11); g.quadraticCurveTo(hx + 2, hy + 2, hx + 4, hy - 6); g.fill();
  g.fillStyle = C.nose; g.beginPath(); g.ellipse(hx + 14.5, hy + 1.5, 2.6, 2, 0, 0, Math.PI * 2); g.fill();
  // Ojo
  const closed = s.blink;
  if (closed) { g.strokeStyle = C.pupil; g.lineWidth = 2; g.beginPath(); g.moveTo(hx + 3, hy - 4); g.lineTo(hx + 10, hy - 4); g.stroke(); }
  else {
    g.fillStyle = C.eye; g.beginPath(); g.ellipse(hx + 6.5, hy - 4, 4.6, 5.2, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.pupil; g.beginPath(); g.ellipse(hx + 7.6, hy - 4, 1.8, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + 8.6, hy - 6, 1.2, 0, Math.PI * 2); g.fill();
  }
  // Bigotes
  g.strokeStyle = 'rgba(247,241,227,0.8)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(hx + 12, hy + 4); g.lineTo(hx + 26, hy + 1); g.moveTo(hx + 12, hy + 6); g.lineTo(hx + 25, hy + 7); g.stroke();
  g.restore();
}

function drawLetter(g, x, y, rot, t, glow = true) {
  g.save(); g.translate(x, y);
  if (glow) {
    const r = 34 + Math.sin(t * 4) * 3;
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, r);
    gr.addColorStop(0, 'rgba(232,184,93,0.55)'); gr.addColorStop(1, 'rgba(232,184,93,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  }
  g.rotate(rot);
  g.fillStyle = C.paper; g.strokeStyle = C.gold; g.lineWidth = 2;
  g.beginPath(); g.moveTo(-15, -11); g.lineTo(15, -12); g.lineTo(16, 10); g.lineTo(-14, 12); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(91,69,39,0.55)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-9, -4); g.lineTo(4, -5); g.moveTo(-9, 1); g.lineTo(8, 0); g.moveTo(-9, 6); g.lineTo(0, 5.5); g.stroke();
  g.strokeStyle = '#c9533b'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(6, 3); g.lineTo(11, 8); g.moveTo(11, 3); g.lineTo(6, 8); g.stroke();
  g.restore();
}

function drawSparkle(g, x, y, r, a) {
  g.save(); g.globalAlpha = a; g.fillStyle = C.goldHi; g.translate(x, y);
  g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.25, -r * 0.25); g.lineTo(r, 0); g.lineTo(r * 0.25, r * 0.25); g.lineTo(0, r); g.lineTo(-r * 0.25, r * 0.25); g.lineTo(-r, 0); g.lineTo(-r * 0.25, -r * 0.25); g.closePath(); g.fill();
  g.restore();
}

// ---------- Juego ----------
class Runner {
  constructor(api, data) {
    this.api = api; this.data = data; this.T = data.tuning;
    this.state = 'intro'; this.raf = 0; this.last = 0; this.layers = null; this.art = null; this.fresh = true;
    this.reset();
    this.loadTheme(data.theme);
    this.onKeyDown = this.onKeyDown.bind(this); this.onKeyUp = this.onKeyUp.bind(this);
    this.onResize = () => this.resize(); this.onVis = () => { if (document.hidden) this.pause(); };
    window.addEventListener('keydown', this.onKeyDown); window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize); document.addEventListener('visibilitychange', this.onVis);
  }

  // Ilustraciones del escenario. Si alguna falla, se usa el dibujo vectorial completo.
  loadTheme(t) {
    if (!t) return;
    const keys = ['far', 'mid', 'ground', 'cat', 'books', 'puddles', 'bunting', 'branch', 'cookies', 'maps'];
    keys.push(...['rest', 'crowDrop', 'lens'].filter((key) => t[key]));
    const art = {}; let pending = keys.length, failed = false;
    const done = () => { if (--pending === 0) { this.art = failed ? null : art; this.draw(); } };
    keys.forEach((k) => { const img = new Image(); img.decoding = 'async'; img.onload = () => { art[k] = k === 'mid' && t.mid.softenSeam ? unmirroredLoop(img) : img; done(); }; img.onerror = () => { failed = true; done(); }; img.src = t.base + t[k].src + (t.v ? '?v=' + t.v : ''); });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVis);
  }

  reset() {
    this.t = 0; this.elapsed = 0; this.progress = 0; this.lives = this.T.lives; this.speed = 0; this.dist = 0;
    this.cat = { y: GROUND, vy: 0, onGround: true, jumps: 0, slide: 0, hold: false, queueSlide: false, inv: 0, hurtT: 0, phase: 0, blinkT: 2 };
    this.obs = []; this.items = []; this.parts = []; this.wind = [];
    this.nextSpawn = 1.7; this.shake = 0; this.boost = 0; this.hits = 0; this.cookies = 0; this.jar = 0;
    this.letter = { x: 0, y: 0, rot: 0, caught: false }; this.catchT = 0; this.count = 0;
    this.lensPhase = null; this.lensHint = '';
    this.shown = { pct: -1, lives: -1, boost: null };
  }

  attach(root) {
    this.root = root;
    this.canvas = root.querySelector('.runner__canvas'); this.g = this.canvas.getContext('2d');
    this.stage = root.querySelector('.runner__stage'); this.overlay = root.querySelector('[data-overlay]');
    this.catchHint = root.querySelector('.runner__catch-hint');
    this.fill = root.querySelector('.runner__fill'); this.pct = root.querySelector('.runner__pct');
    this.track = root.querySelector('.runner__track'); this.lifeEls = [...root.querySelectorAll('.runner__life')];
    this.jarEl = root.querySelector('.runner__jar');
    this.shown = { pct: -1, lives: -1, boost: null };
    this.bindPointer();
    root.querySelector('[data-runner="jump"]').addEventListener('pointerdown', (e) => { e.preventDefault(); this.jump(); });
    const slideBtn = root.querySelector('[data-runner="slide"]');
    slideBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); slideBtn.setPointerCapture?.(e.pointerId); this.slideStart(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => slideBtn.addEventListener(ev, () => this.slideEnd()));
    root.querySelectorAll('.runner__btn').forEach((b) => b.addEventListener('click', (e) => { if (e.detail === 0) { b.dataset.runner === 'jump' ? this.jump() : (this.slideStart(), setTimeout(() => this.slideEnd(), 60)); } }));
    this.overlay.addEventListener('click', (e) => {
      const b = e.target.closest('[data-runner]'); if (!b) return;
      const a = b.dataset.runner;
      if (a === 'start') this.start();
      else if (a === 'cinema') this.playCinema();
      else if (a === 'story') this.nextStory();
      else if (a === 'replay') { this.story = { step: 0, next: performance.now() + this.storyMs(0) }; this.showOverlay(); }
      else if (a === 'skip') this.endCinema();
      else if (a === 'retry') this.start();
      else if (a === 'retry-lens') { this.beginLensCatch(true); this.showOverlay(); this.centerView(); }
      else if (a === 'resume') this.resume();
    });
    if (this.state === 'run' || this.state === 'count' || this.state === 'catch') { this.prevState = this.state; this.state = 'paused'; }
    if (this.state === 'cinema') { this.state = 'intro'; this.story = null; }
    this.resize();
    // Al entrar: video de la pista volando → Emilia → Cucho → «¡A correr!»
    if (this.fresh && this.data.cinema) { this.fresh = false; this.playCinema(); } else { this.fresh = false; this.showOverlay(); }
    this.loop();
  }

  bindPointer() {
    const cv = this.canvas;
    let pid = null, y0 = 0, pending = false, swiping = false, timer = 0;
    cv.addEventListener('pointerdown', (e) => {
      if (!this.canJump()) return;
      e.preventDefault(); pid = e.pointerId; y0 = e.clientY; pending = true; swiping = false;
      if (this.state === 'catch') { pending = false; this.jump(); return; }
      cv.setPointerCapture?.(pid);
      clearTimeout(timer); timer = setTimeout(() => { if (pending) { pending = false; this.jump(); } }, 110);
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid || swiping) return;
      if (e.clientY - y0 > 22) { pending = false; swiping = true; clearTimeout(timer); this.slideStart(); }
    });
    const end = (e) => {
      if (e.pointerId !== pid) return;
      clearTimeout(timer);
      if (pending) this.jump();
      if (swiping) this.slideEnd();
      pending = false; swiping = false; pid = null;
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }

  resize() {
    if (!this.canvas?.isConnected) return;
    const w = this.stage.clientWidth || 360;
    const h = Math.round(clamp(w * 0.56, 250, 460));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.height = h + 'px';
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.scale = (h * dpr) / H; this.W = (H * w) / h;
    this.catX = Math.round(this.W * 0.2);
    this.layers = { far: makeLayer(this.scale, 1100, drawCity), mid: makeLayer(this.scale, 950, drawGarden) };
    const sky = this.g.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#17424a'); sky.addColorStop(0.55, '#c97a52'); sky.addColorStop(1, '#f2c47c');
    this.sky = sky;
    this.draw();
  }

  // ----- Entrada -----
  onKeyDown(e) {
    if (!this.canvas?.isConnected) return;
    const tag = document.activeElement?.tagName;
    if (this.state === 'cinema' && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); this.endCinema(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { if (this.state === 'run' || this.state === 'catch') { e.preventDefault(); this.pause(); } return; }
    if (!this.canJump()) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (tag === 'INPUT') return;
      e.preventDefault(); if (!e.repeat) this.jump();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault(); if (!e.repeat) this.slideStart();
    }
  }
  onKeyUp(e) { if (e.code === 'ArrowDown' || e.code === 'KeyS') this.slideEnd(); }

  canJump() { return this.state === 'run' || (this.state === 'catch' && this.data.lensCatch && !this.letter.caught); }

  jump() {
    if (!this.canJump()) return;
    const c = this.cat;
    if (c.slide > 0) { c.slide = 0; c.hold = false; }
    if (c.onGround) {
      c.vy = JUMP_V; c.onGround = false; c.jumps = 1; this.api.sfx.jump();
      this.puff(this.catX - 6, GROUND, 6, 'dust');
    } else if (c.jumps < 2) {
      c.vy = DJUMP_V; c.jumps = 2; this.api.sfx.doubleJump();
      this.puff(this.catX, c.y - 20, 8, 'ring');
    }
  }
  slideStart() {
    if (this.state !== 'run') return;
    const c = this.cat; c.hold = true;
    if (c.onGround) { if (c.slide <= 0) this.api.sfx.slide(); c.slide = Math.max(c.slide, 0.5); }
    else { c.vy = Math.max(c.vy, 950); c.queueSlide = true; }
  }
  slideEnd() { this.cat.hold = false; }

  // ----- Estados -----
  start() {
    this.reset(); this.state = 'count'; this.count = 3; this.countT = 0;
    this.overlay.innerHTML = ''; this.overlay.hidden = true; this.api.sfx.tick();
    this.centerView();
    this.api.announce('Prepárate: tres, dos, uno');
  }
  // Escena de video antes de correr. Si no carga (por ejemplo sin conexión), se pasa directo al juego.
  playCinema() {
    const c = this.data.cinema; if (!c) { this.start(); return; }
    this.state = 'cinema';
    const o = this.overlay; o.hidden = false; o.classList.add('is-cinema');
    const lines = (c.lines || []).map((l, i) => {
      const copy = `${l.who ? `<b>${l.who}</b>` : ''}<span>${l.text}</span>`;
      const content = l.portrait ? `<img class="balloon__portrait" src="${face(l.portrait, l.mood)}" alt="" width="48" height="54" decoding="async"><div>${copy}</div>` : copy;
      const portraitClass = l.portrait ? ` balloon--portrait${l.x >= 45 ? ' balloon--portrait-right' : ''}` : '';
      return `<div class="balloon ${l.kind === 'sfx' ? 'balloon--sfx' : ''} ${l.cat ? 'balloon--cat' : ''} balloon--${l.tail || 'down'}${portraitClass}" data-line="${i}" style="--cinema-x:${l.x}%;top:${l.y}%" hidden>${content}</div>`;
    }).join('');
    o.innerHTML = `<div class="runner__cinema"><video playsinline muted preload="auto" aria-label="${c.label}"></video>${lines}<p class="sr" aria-live="polite" data-cinema-say></p><button type="button" class="btn btn--small runner__skip" data-runner="skip"><span>Saltar escena</span>${icon('arrow-right', 'ic--trail')}</button></div>`;
    const v = o.querySelector('video');
    v.muted = true;
    const shown = new Set(), played = new Set(), live = o.querySelector('[data-cinema-say]');
    const sync = () => {
      if (this.state !== 'cinema') return;
      const t = v.currentTime;
      (c.lines || []).forEach((l, i) => {
        const el = o.querySelector(`[data-line="${i}"]`), on = t >= l.at && t < l.to;
        if (!el) return;
        if (on && el.hidden) { el.hidden = false; if (!this.api.reduced() && el.animate) el.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' }); if (!shown.has(i)) { shown.add(i); live.textContent = (l.who ? l.who + ': ' : '') + l.text; } }
        else if (!on && !el.hidden) el.hidden = true;
      });
      (c.sounds || []).forEach((s, i) => { if (t >= s.at && !played.has(i)) { played.add(i); this.api.sfx[s.sfx]?.(); } });
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(sync); else requestAnimationFrame(sync);
    };
    v.addEventListener('playing', sync, { once: true });
    v.addEventListener('ended', () => this.endCinema());
    v.addEventListener('error', () => this.endCinema());
    v.src = c.intro;
    const p = v.play(); if (p && p.catch) p.catch(() => this.endCinema());
    this.centerView();
    o.querySelector('[data-runner="skip"]').focus({ preventScroll: true });
  }
  endCinema() {
    if (this.state !== 'cinema') return;
    const v = this.overlay.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    this.overlay.classList.remove('is-cinema');
    this.api.markIntroSeen();
    this.state = 'intro'; this.story = { step: 0, next: performance.now() + this.storyMs(0) };
    this.showOverlay();
  }

  // Volver a empezar desde cero (al salir y regresar a la persecución).
  restartIntro() {
    this.reset(); this.state = 'intro'; this.story = null; this.fresh = true; this.prevState = null;
  }

  pause() {
    if (this.state !== 'run' && this.state !== 'count' && this.state !== 'catch') return;
    this.prevState = this.state; this.state = 'paused'; this.cat.hold = false; this.showOverlay();
  }
  resume() { this.state = this.prevState || 'run'; this.overlay.hidden = true; this.overlay.innerHTML = ''; this.last = 0; this.centerView(); }

  // Al ocultar la tarjeta el escenario se encoge: dejamos marcador, juego y botones a la vista.
  centerView() {
    const r = this.root.getBoundingClientRect();
    const topBar = document.getElementById('top')?.offsetHeight || 0;
    const room = window.innerHeight - topBar;
    const y = window.scrollY + r.top - topBar - Math.max(8, (room - r.height) / 2);
    window.scrollTo({ top: Math.max(0, y), behavior: this.api.reduced() ? 'auto' : 'smooth' });
  }

  storyMs(step) { return Math.max(3500, Math.min(7000, (this.data.intro[step]?.text.length || 60) * 45)); }
  nextStory() {
    if (!this.story || this.state !== 'intro') return;
    this.story.step += 1; this.story.next = performance.now() + this.storyMs(this.story.step);
    this.api.sfx.tap(); this.showOverlay();
    if (this.story.step >= this.data.intro.length) this.overlay.querySelector('[data-runner="start"]')?.focus({ preventScroll: true });
  }

  showOverlay() {
    const d = this.data, ui = this.api.ui, o = this.overlay;
    if (!o) return;
    const card = (inner) => `<div class="runner__card">${inner}</div>`;
    o.classList.toggle('is-story', this.state === 'intro');
    if (this.state === 'intro') {
      if (!this.story) this.story = { step: 0, next: performance.now() + this.storyMs(0) };
      const s = d.intro[this.story.step];
      if (s) {
        const name = s.who === 'cucho' ? 'Cucho' : 'Emilia';
        o.innerHTML = `<button type="button" class="rpanel rpanel--${s.who} ${s.at === 'bottom' ? 'rpanel--bottom' : ''}" style="--ar:${s.ar || 1.05}" data-runner="story" aria-label="${name}: ${s.text} Toca para seguir.">
          <img src="${s.img}" alt="" style="object-position:${s.pos || '50% 30%'}"><span class="balloon balloon--down"><b>${name}</b><span>${s.text}</span></span>
          <span class="rpanel__dots" aria-hidden="true">${d.intro.map((_, i) => `<i class="${i === this.story.step ? 'is-on' : ''}"></i>`).join('')}</span></button>`;
        this.api.announce(`${name}: ${s.text}`);
      } else {
        o.innerHTML = `<div class="rstart"><button type="button" class="btn btn--gold btn--lg" data-runner="start"><span>¡A correr!</span>${icon('arrow-right', 'ic--trail')}</button>
          <div class="row"><button type="button" class="btn btn--small rstart__link" data-runner="replay">${icon('chat-circle-dots')}<span>Ver la historia</span></button>${d.cinema ? `<button type="button" class="btn btn--small rstart__link" data-runner="cinema">${icon('eye')}<span>Ver la escena</span></button>` : ''}</div></div>`;
      }
    } else if (this.state === 'paused') {
      o.innerHTML = card(`<h3>Pausa</h3><p>${d.lensCatch ? 'Cucho y el cuervo esperan.' : 'Cucho espera agazapado. La carta también se detuvo.'}</p><div class="row"><button type="button" class="btn btn--primary btn--lg" data-runner="resume"><span>Continuar</span>${icon('arrow-right', 'ic--trail')}</button><button type="button" class="btn" data-runner="retry">${icon('arrow-counter-clockwise')}<span>Empezar de nuevo</span></button></div>`);
    } else if (this.state === 'lost') {
      o.innerHTML = this.lensPhase === 'missed'
        ? card(`<h3>¡Por poco!</h3><p>El lente cayó por el borde. Prueba otro salto.</p><button type="button" class="btn btn--gold btn--lg" data-runner="retry-lens">${icon('arrow-counter-clockwise')}<span>Reintentar el salto</span></button>`)
        : card(`<h3>${d.lose.title}</h3><p>${d.lose.text}</p><p class="small">Llegaste al ${Math.round(this.progress)} % del camino.</p><button type="button" class="btn btn--gold btn--lg" data-runner="retry">${icon('arrow-counter-clockwise')}<span>Reintentar</span></button>`);
    } else if (this.state === 'won') {
      const r = this.result || {};
      o.innerHTML = card(`<div class="runner__win"><img src="${d.art.win}" alt="${d.lensCatch ? 'Cucho con el lente ámbar' : 'Cucho con la carta en la boca'}" width="194" height="268"><div><h3>${d.win.title}</h3><p>${d.win.text}</p>
        <p class="runner__stats"><span>${icon('compass')}${Math.round(this.elapsed)} s</span><span>${icon('sparkle')}${this.cookies} galletas</span><span>${icon('paw-print')}${this.hits} choques</span></p>
        ${r.xp ? `<span class="tag tag--good">+${r.xp} XP guardados</span>` : r.charge ? `<span class="tag tag--good">+1 carga de Intuición · ${r.charge}/3</span>` : `<span class="tag">Cargas de Intuición: ${r.charges || 0}/3 (máximo)</span>`}</div></div>
        ${ui.say(d.win.say.who, d.win.say.mood, d.win.say.text)}
        <div class="row"><button type="button" class="btn btn--primary" data-runner="retry">${icon('arrow-counter-clockwise')}<span>Jugar otra vez</span></button><button type="button" class="btn" data-action="go" data-arg="inicio">${icon('house-line')}<span>Volver a la Guarida</span></button></div>`);
    } else { o.hidden = true; o.innerHTML = ''; return; }
    o.hidden = false;
    const focusable = o.querySelector('[data-runner]');
    if (focusable && document.activeElement && this.root.contains(document.activeElement)) focusable.focus({ preventScroll: true });
  }

  hit() {
    const c = this.cat;
    this.lives -= 1; this.hits += 1; c.inv = 1.5; c.hurtT = 0.45;
    this.progress = Math.max(0, this.progress - this.T.hitPenalty);
    if (!this.api.reduced()) this.shake = 0.3;
    this.api.sfx.bump(); this.puff(this.catX + 10, c.y - 24, 10, 'hit');
    if (this.lives <= 0) {
      this.state = 'lost'; this.api.sfx.soft(); this.showOverlay();
      this.api.announce('Se acabaron las vidas. Puedes reintentar.');
    } else this.api.announce(`¡Choque! Quedan ${this.lives} vidas`);
  }

  spawn() {
    const p = this.progress, x = this.W + 40;
    const r = Math.random();
    const hard = p > 40;
    if (r < 0.28) this.obs.push(this.books(x));
    else if (r < 0.48) this.obs.push({ type: 'puddle', x, w: 78, idx: Math.floor(Math.random() * 2) });
    else if (r < 0.7) this.obs.push(Math.random() < 0.5 ? { type: 'banner', x, w: 96 } : { type: 'branch', x, w: 84 });
    else if (r < 0.84) { this.obs.push(this.books(x)); this.items.push({ x: x + 20, y: GROUND - 205, taken: false, idx: Math.floor(Math.random() * 4) }); }
    else if (r < 0.93) this.items.push({ x, y: GROUND - (Math.random() < 0.5 ? 110 : 215), taken: false, idx: Math.floor(Math.random() * 4) });
    else { this.obs.push({ type: 'puddle', x, w: 70, idx: Math.floor(Math.random() * 2) }); if (hard) this.obs.push(this.books(x + 230)); }
    const gap = rand(1.05, 1.7) * (this.T.baseSpeed / this.speed);
    const last = this.obs[this.obs.length - 1];
    this.nextSpawn = Math.max(gap, last && last.x > x ? (last.x - x + 260) / this.speed : 0.9);
  }
  books(x) {
    if (this.art) {
      const idx = Math.floor(Math.random() * 3), r = this.data.theme.books.rects[idx], h = rand(42, 54);
      return { type: 'books', x, idx, h, w: Math.round(h * r[2] / r[3]) };
    }
    const n = 2 + Math.floor(Math.random() * 2), stack = [];
    let h = 0;
    for (let i = 0; i < n; i++) { const bh = 13 + Math.random() * 4; stack.push({ h: bh, w: 44 + Math.random() * 10, dx: rand(-4, 4), c: BOOKS[Math.floor(Math.random() * BOOKS.length)] }); h += bh; }
    return { type: 'books', x, w: 52, h, stack };
  }

  puff(x, y, n, kind) {
    if (this.api.reduced() && kind !== 'hit') n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = kind === 'ring' ? (Math.PI * 2 * i) / n : rand(Math.PI, Math.PI * 2);
      const sp = kind === 'spark' ? rand(80, 200) : rand(40, 120);
      this.parts.push({ x, y, vx: Math.cos(a) * sp - (kind === 'dust' ? 60 : 0), vy: Math.sin(a) * sp, life: 0, max: rand(0.35, 0.7), kind });
    }
  }

  catBox() {
    const c = this.cat, x = this.catX;
    return c.slide > 0 ? { x: x - 30, y: c.y - 24, w: 62, h: 22 } : { x: x - 26, y: c.y - 48, w: 54, h: 44 };
  }
  obsBox(o) {
    if (o.type === 'books') return { x: o.x + 4, y: GROUND - o.h + 3, w: o.w - 8, h: o.h - 3 };
    if (o.type === 'puddle') return { x: o.x + 12, y: GROUND - 6, w: o.w - 24, h: 8 };
    return { x: o.x + 8, y: 0, w: o.w - 16, h: GROUND - 36 };
  }

  // ----- Bucle -----
  loop() {
    cancelAnimationFrame(this.raf);
    const step = (now) => {
      if (!this.canvas?.isConnected) { this.raf = 0; if (this.state === 'run' || this.state === 'count') this.state = 'paused'; return; }
      const dt = this.last ? Math.min((now - this.last) / 1000, 1 / 30) : 1 / 60;
      this.last = now;
      this.update(dt); this.draw(); this.hud();
      this.raf = requestAnimationFrame(step);
    };
    this.last = 0; this.raf = requestAnimationFrame(step);
  }

  update(dt) {
    const c = this.cat, T = this.T;
    this.t += dt;
    c.blinkT -= dt; if (c.blinkT < -0.12) c.blinkT = rand(1.5, 4);
    if (this.shake > 0) this.shake -= dt;
    this.parts = this.parts.filter((p) => (p.life += dt) < p.max);
    this.parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'dust') p.vy += 200 * dt; });

    if (this.state === 'intro' && this.story && this.story.step < this.data.intro.length && performance.now() > this.story.next) this.nextStory();
    if (this.state === 'intro' || this.state === 'lost' || this.state === 'won' || this.state === 'cinema') {
      const amb = 0; // fuera de la carrera el escenario queda quieto
      this.dist += amb * dt; c.phase += dt * 2;
      if (!this.lensPhase) this.letterFloat(this.state === 'won' ? 100 : 30);
      return;
    }
    if (this.state === 'paused') return;
    if (this.state === 'count') {
      this.countT += dt;
      if (this.countT >= 0.5) { this.countT = 0; this.count -= 1; if (this.count > 0) this.api.sfx.tick(); else { this.state = 'run'; this.api.sfx.go(); this.api.announce('¡Ya!'); } }
      this.letterFloat(0); return;
    }

    if (this.state === 'run') {
      this.elapsed += dt;
      this.boost = Math.max(0, this.boost - dt);
      this.progress = Math.min(100, this.progress + dt * (100 / T.seconds) * (this.boost > 0 ? 1.6 : 1));
      this.speed = lerp(T.baseSpeed, T.maxSpeed, this.progress / 100) + (this.boost > 0 ? 130 : 0);
    } else if (this.state === 'catch') {
      this.speed = Math.max(90, this.speed - 300 * dt);
    }
    this.dist += this.speed * dt;
    c.phase += dt * this.speed / 34;
    c.inv = Math.max(0, c.inv - dt); c.hurtT = Math.max(0, (c.hurtT || 0) - dt);

    // Física de Cucho
    if (!c.onGround) {
      c.vy += GRAV * dt; c.y += c.vy * dt;
      if (c.y >= GROUND) {
        c.y = GROUND; c.vy = 0; c.onGround = true; c.jumps = 0;
        this.puff(this.catX - 4, GROUND, 4, 'dust');
        if (c.queueSlide || c.hold) { c.queueSlide = false; if (c.hold) { c.slide = 0.5; this.api.sfx.slide(); } }
      }
    }
    if (c.slide > 0) { if (c.hold && c.onGround) c.slide = Math.max(c.slide, 0.12); else c.slide -= dt; }

    // Mundo
    this.obs.forEach((o) => (o.x -= this.speed * dt)); this.obs = this.obs.filter((o) => o.x > -140);
    this.items.forEach((it) => (it.x -= this.speed * dt)); this.items = this.items.filter((it) => it.x > -40 && !it.taken);
    if (!this.api.reduced() || Math.random() < 0.3) {
      if (Math.random() < dt * (this.boost > 0 ? 26 : 12)) this.wind.push({ x: this.W + 20, y: rand(30, GROUND - 20), len: rand(30, 90), v: rand(1.3, 1.8) });
    }
    this.wind.forEach((w) => (w.x -= this.speed * w.v * dt)); this.wind = this.wind.filter((w) => w.x + w.len > -10);

    if (this.state === 'run') {
      if (this.progress < 94) { this.nextSpawn -= dt; if (this.nextSpawn <= 0) this.spawn(); }
      const cb = this.catBox();
      const hitTest = (b) => cb.x < b.x + b.w && cb.x + cb.w > b.x && cb.y < b.y + b.h && cb.y + cb.h > b.y;
      if (c.inv <= 0) for (const o of this.obs) { if (hitTest(this.obsBox(o))) { this.hit(); break; } }
      for (const it of this.items) {
        if (!it.taken && hitTest({ x: it.x - 16, y: it.y - 16, w: 32, h: 32 })) {
          it.taken = true; this.cookies += 1; this.boost = T.boostSeconds; this.progress = Math.min(100, this.progress + T.cookieBonus);
          this.api.sfx.boost(); this.puff(it.x, it.y, 12, 'spark');
          // Cada 3 galletas Cucho recupera una vida (si le falta alguna).
          this.jar += 1;
          if (this.jar >= (T.cookiesPerLife || 3)) {
            this.jar = 0;
            if (this.lives < T.lives) { this.lives += 1; this.api.sfx.solve(); this.puff(this.catX, c.y - 40, 14, 'spark'); this.api.announce(`¡Tres galletas! Cucho recupera una vida. Tiene ${this.lives}.`); this.lifeFx = true; }
          }
        }
      }
      this.letterFloat(this.progress);
      if (this.progress >= 100 && this.state === 'run') {
        if (this.data.lensCatch) this.beginLensCatch();
        else { this.state = 'catch'; this.catchT = 0; c.hold = false; c.slide = 0; }
      }
    } else if (this.state === 'catch' && this.data.lensCatch) {
      this.updateLensCatch(dt);
    } else if (this.state === 'catch') {
      this.catchT += dt;
      if (c.onGround && !this.letter.caught && this.catchT > 0.2) { c.vy = -1080; c.onGround = false; c.jumps = 2; this.api.sfx.jump(); }
      const L = this.letter;
      if (!L.caught) {
        const tx = this.catX + 34, ty = c.y - 52;
        L.x = lerp(L.x, tx, Math.min(1, dt * 6)); L.y = lerp(L.y, ty, Math.min(1, dt * 6)); L.rot = lerp(L.rot, 0.2, dt * 5);
        const grab = this.art ? this.catchT >= 6 / 14 : Math.hypot(L.x - tx, L.y - ty) < 16 && this.catchT > 0.35;
        if (grab) { L.caught = true; this.api.sfx.meow(); this.puff(this.art ? this.catX + 40 : L.x, this.art ? c.y - 50 : L.y, 16, 'spark'); }
      }
      if (L.caught && c.onGround && this.catchT > (this.art ? 2.0 : 1.2)) this.finish();
    }
  }

  beginLensCatch(retry = false) {
    this.state = 'catch'; this.catchT = 0; this.lensPhase = 'ready';
    this.obs = []; this.items = []; this.cat.hold = false; this.cat.slide = 0; this.cat.queueSlide = false;
    Object.assign(this.letter, { x: this.catX + 74, y: GROUND - 175, rot: 0, caught: false });
    if (retry) Object.assign(this.cat, { y: GROUND, vy: 0, onGround: true, jumps: 0 });
    this.lensHint = 'Prepárate: el cuervo va a soltar el lente'; this.api.announce(this.lensHint);
  }

  updateLensCatch(dt) {
    this.catchT += dt;
    if (this.lensPhase === 'caught') {
      if (this.cat.onGround) this.finish();
      return;
    }
    if (this.catchT < LENS_RELEASE) return;
    if (this.lensPhase === 'ready') {
      this.lensPhase = 'fall'; this.lensHint = '¡Salta para atrapar el lente!';
      this.api.sfx.go(); this.api.announce(this.lensHint);
    }
    const time = this.catchT - LENS_RELEASE, lens = this.letter;
    lens.x = this.catX + 74 - Math.min(22, time * 21);
    lens.y = GROUND - 175 + 36 * time + 130 * time * time;
    lens.rot = time * 2;
    const c = this.cat;
    if (!c.onGround && Math.abs(lens.x - (this.catX + 36)) < 43 && Math.abs(lens.y - (c.y - 44)) < 24) {
      this.lensPhase = 'caught'; lens.caught = true; this.lensHint = '';
      this.api.sfx.meow(); this.puff(lens.x, lens.y, 16, 'spark');
    } else if (lens.y > GROUND + 14) {
      this.lensPhase = 'missed'; this.state = 'lost'; this.lensHint = '';
      this.api.sfx.soft(); this.api.announce('El lente cayó por el borde. Puedes reintentar el salto.'); this.showOverlay();
    }
  }

  letterFloat(progress) {
    const L = this.letter;
    const gap = lerp(this.W * 0.6, 64, clamp(progress, 0, 100) / 100);
    L.x = this.catX + gap;
    L.y = GROUND - 150 + Math.sin(this.t * 2.3) * 30 + Math.sin(this.t * 5.3) * 7;
    L.rot = Math.sin(this.t * 3) * 0.35;
  }

  finish() {
    this.state = 'won';
    this.result = this.api.onWin({ seconds: Math.round(this.elapsed), hits: this.hits, cookies: this.cookies }) || {};
    this.api.sfx.win();
    this.showOverlay();
  }

  // ----- Dibujo -----
  draw() {
    const g = this.g; if (!g || !this.layers) return;
    const W = this.W, c = this.cat;
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.shake > 0) g.translate(rand(-4, 4) * this.shake * 3, rand(-3, 3) * this.shake * 3);
    if (this.art) this.drawArtLayers(g, W);
    else this.drawVectorLayers(g, W);
    // Viento
    g.strokeStyle = 'rgba(255,248,230,0.45)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
    this.wind.forEach((w) => { g.moveTo(w.x, w.y); g.lineTo(w.x + w.len, w.y); }); g.stroke();
    this.drawItemsAndObstacles(g);
    this.drawWorldTop(g, W, c);
  }

  drawArtLayers(g, W) {
    const T = this.data.theme, A = this.art;
    g.fillStyle = '#5a3b22'; g.fillRect(-10, GROUND, W + 20, H - GROUND + 10);
    if (T.far.panoramaFraction) this.drawPanorama(A.far, T.far.panoramaFraction, W);
    else this.tileImg(A.far, T.far.parallax, 0, H);
    this.tileImg(A.mid, T.mid.parallax, GROUND + 6 - T.mid.height, T.mid.height);
    g.save(); this.clipRoof(g, W);
    this.tileImg(A.ground, 1, GROUND + T.ground.top, T.ground.height);
    g.restore();
  }

  clipRoof(g, W) {
    if (!this.lensPhase) return;
    const edge = lerp(W + 16, this.catX + 46, clamp(this.catchT / LENS_RELEASE, 0, 1)), nextRoof = edge + 76;
    g.beginPath(); g.rect(-16, 0, edge + 16, H + 16); g.rect(nextRoof, 0, W + 16, H + 16); g.clip();
  }

  drawPanorama(img, sourceFraction, W) {
    const sourceWidth = img.width * sourceFraction;
    const margin = 12;
    const scale = Math.max((W + margin * 2) / sourceWidth, (H + margin * 2) / img.height);
    const w = sourceWidth * scale, h = img.height * scale;
    const travel = clamp(this.dist / (this.T.seconds * this.T.maxSpeed), 0, 1);
    const x = -margin - (w - W - margin * 2) * travel;
    this.g.drawImage(img, 0, 0, sourceWidth, img.height, x, (H - h) / 2, w, h);
  }

  tileImg(img, factor, y, h) {
    const w = (img.width * h) / img.height, off = (this.dist * factor) % w;
    for (let x = -off; x < this.W; x += w) this.g.drawImage(img, x, y, w + 0.6, h);
  }

  drawVectorLayers(g, W) {
    g.fillStyle = this.sky; g.fillRect(-10, -10, W + 20, H + 10);
    const sun = g.createRadialGradient(W * 0.78, 118, 10, W * 0.78, 118, 90);
    sun.addColorStop(0, 'rgba(255,236,190,0.95)'); sun.addColorStop(0.35, 'rgba(255,214,140,0.5)'); sun.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = sun; g.beginPath(); g.arc(W * 0.78, 118, 90, 0, Math.PI * 2); g.fill();
    this.tile(this.layers.far, 0.15); this.tile(this.layers.mid, 0.45);
    // Suelo: césped, adoquines y tierra
    g.save(); this.clipRoof(g, W);
    g.fillStyle = '#4c7a4c'; g.fillRect(-10, GROUND - 2, W + 20, 9);
    g.fillStyle = '#a9804f'; g.fillRect(-10, GROUND + 7, W + 20, 30);
    g.fillStyle = '#7d5a35'; g.fillRect(-10, GROUND + 37, W + 20, H - GROUND);
    g.strokeStyle = 'rgba(91,62,33,0.6)'; g.lineWidth = 2; g.beginPath();
    const off = this.dist % 46;
    for (let x = -off; x < W + 46; x += 46) { g.moveTo(x, GROUND + 7); g.lineTo(x, GROUND + 22); g.moveTo(x + 23, GROUND + 22); g.lineTo(x + 23, GROUND + 37); }
    g.moveTo(-10, GROUND + 22); g.lineTo(W + 10, GROUND + 22); g.stroke();
    g.fillStyle = 'rgba(60,40,20,0.35)';
    const off2 = this.dist % 70;
    for (let x = -off2; x < W + 70; x += 70) { g.fillRect(x + 10, GROUND + 46, 4, 3); g.fillRect(x + 42, GROUND + 58, 3, 3); }
    g.restore();
  }

  drawItemsAndObstacles(g) {
    // Galletas
    this.items.forEach((it) => {
      const y = it.y + Math.sin(this.t * 4 + it.x * 0.02) * 4;
      const gl = g.createRadialGradient(it.x, y, 3, it.x, y, 24); gl.addColorStop(0, 'rgba(232,184,93,0.6)'); gl.addColorStop(1, 'rgba(232,184,93,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(it.x, y, 24, 0, Math.PI * 2); g.fill();
      if (this.art) { const r = this.data.theme.cookies.rects[it.idx || 0], sz = 27; g.drawImage(this.art.cookies, r[0], r[1], r[2], r[3], it.x - sz / 2, y - sz / 2, sz, (sz * r[3]) / r[2]); return; }
      g.fillStyle = C.gold; g.beginPath(); g.arc(it.x, y, 11, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b98222'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#6b4220'; [[-4, -3], [3, -5], [4, 3], [-3, 4]].forEach(([dx, dy]) => { g.beginPath(); g.arc(it.x + dx, y + dy, 1.7, 0, Math.PI * 2); g.fill(); });
    });
    // Obstáculos
    this.obs.forEach((o) => this.drawObstacle(g, o));
  }

  drawMap(g, x, y, rot, glow, small = false) {
    if (!this.art) {
      if (this.data.lensCatch) this.drawLens(g, x, y, rot, 26);
      else drawLetter(g, x, y, rot, this.t, glow);
      return;
    }
    if (glow) {
      const r = 36 + Math.sin(this.t * 4) * 3, gr = g.createRadialGradient(x, y, 4, x, y, r);
      gr.addColorStop(0, 'rgba(232,184,93,0.55)'); gr.addColorStop(1, 'rgba(232,184,93,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const rects = this.data.theme.maps.rects, rc = rects[small ? 0 : Math.floor(this.t * 7) % rects.length];
    const h = small ? 22 : 34, w = (h * rc[2]) / rc[3];
    g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(this.art.maps, rc[0], rc[1], rc[2], rc[3], -w / 2, -h / 2, w, h); g.restore();
  }

  drawLens(g, x, y, rot, size) {
    g.save(); g.translate(x, y); g.rotate(rot);
    if (this.art?.lens) g.drawImage(this.art.lens, -size / 2, -size / 2, size, size);
    else {
      g.fillStyle = '#f0ae4b'; g.strokeStyle = '#765020'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(0, 0, size * 0.38, size * 0.46, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.restore();
  }

  drawLensCatch(g) {
    const lens = this.letter;
    if (this.lensPhase === 'ready') {
      this.drawMap(g, lens.x, lens.y, 0, true);
      return;
    }
    const time = this.catchT - LENS_RELEASE;
    if (this.art?.crowDrop) {
      const img = this.art.crowDrop, w = img.width, h = img.height, scale = 0.13;
      // La pose original incluye un lente abajo a la izquierda. Ese sector se deja fuera al dibujar el cuervo.
      const top = Math.round(h * 0.82), left = Math.round(w * 0.17);
      g.save(); g.translate(this.catX + 82 + 165 * time, GROUND - 222 - 95 * time); g.scale(-scale, scale);
      g.drawImage(img, 0, 0, w, top, 0, 0, w, top);
      g.drawImage(img, left, top, w - left, h - top, left, top, w - left, h - top);
      g.restore();
    }
    if (this.lensPhase === 'fall') this.drawLens(g, lens.x, lens.y, lens.rot, 38);
  }

  catFrame(pose, s) {
    const c = this.cat;
    if (pose === 'run') return 'run' + (((Math.floor((s.phase / (Math.PI * 2)) * 10) % 10) + 10) % 10);
    if (pose === 'hurt') return 'hurt' + Math.min(4, Math.floor(((0.45 - c.hurtT) / 0.45) * 5));
    if (pose === 'jump') { const v = s.vy; return v < -500 ? 'jump0' : v < -150 ? 'jump1' : v < 150 ? 'jump2' : v < 500 ? 'jump3' : 'jump4'; }
    if (pose === 'slide') return 'slide' + (Math.floor(s.t * 10) % 3);
    if (pose === 'catch') { const k = Math.floor(this.catchT * 14); return k <= 10 ? 'catch' + k : 'land' + Math.min(9, Math.floor((this.catchT - 11 / 14) * 10)); }
    if (pose === 'won') return 'land9';
    if (pose === 'dizzy') return 'dizzy' + (Math.floor(s.t * 8) % 6);
    return 'idle0';
  }

  drawCatSprite(g, x, y, pose, s) {
    // Cucho "haciendo cosas de gato" (estambre, lamerse la pata, estirarse), en ida y vuelta.
    if (pose === 'rest' && this.art.rest) {
      const R = this.data.theme.rest, [rw, rh] = R.cell, n = R.count, period = 2 * n - 2;
      const k = Math.floor(s.t * (R.fps || 10)) % period, f = k < n ? k : period - k;
      const h = R.height, w = (h * rw) / rh;
      g.drawImage(this.art.rest, (f % R.cols) * rw, Math.floor(f / R.cols) * rh, rw, rh, x - w * R.bodyX, y - h + 3, w, h);
      return;
    }
    const T = this.data.theme.cat, img = this.art.cat, cw = T.cell[0], ch = T.cell[1], cols = T.cols || 99;
    const i = Math.max(0, T.frames.indexOf(this.catFrame(pose, s))), h = T.height, w = (h * cw) / ch;
    g.save(); g.translate(x, y);
    g.drawImage(img, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch, -w * T.bodyX, -h + 3, w, h);
    g.restore();
  }

  drawWorldTop(g, W, c) {
    // Carta (si no está en la boca de Cucho)
    if (this.lensPhase) this.drawLensCatch(g);
    else if (!this.letter.caught && !(this.art && (this.state === 'catch' || this.state === 'won'))) {
      this.drawMap(g, this.letter.x, this.letter.y, this.letter.rot, true);
      if (Math.sin(this.t * 7) > 0.6) drawSparkle(g, this.letter.x + 20, this.letter.y - 16, 5, 0.9);
    }
    // Estela de viento detrás de Cucho
    if (this.state === 'run' || this.state === 'catch') {
      g.strokeStyle = this.boost > 0 ? 'rgba(255,214,140,0.75)' : 'rgba(255,248,230,0.5)'; g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i < 3; i++) { const yy = c.y - 18 - i * 12, l = 20 + ((this.t * 300 + i * 40) % 30); g.moveTo(this.catX - 44 - l, yy); g.lineTo(this.catX - 40, yy); }
      g.stroke();
    }
    // Cucho
    const blinkInv = c.inv > 0 && !(this.art && c.hurtT > 0) && Math.floor(c.inv * 10) % 2 === 0;
    g.save(); if (blinkInv) g.globalAlpha = 0.35;
    const pose = !this.data.lensCatch && this.state === 'catch' && (this.art || !c.onGround) ? 'catch'
      : !this.data.lensCatch && this.art && this.state === 'won' ? 'won'
      : this.art && (this.state === 'lost' || this.state === 'intro' || (this.state === 'paused' && !this.lensPhase)) && this.art.rest ? 'rest'
      : this.art && this.state === 'lost' ? 'dizzy'
      : !c.onGround ? 'jump'
      : c.slide > 0 ? 'slide'
      : this.art && c.hurtT > 0 && this.state === 'run' ? 'hurt'
      : (this.state === 'run' || this.state === 'catch') ? 'run' : 'idle';
    const st = { pose, phase: c.phase, vy: c.vy, t: this.t, blink: c.blinkT < 0 };
    if (this.art) this.drawCatSprite(g, this.catX, c.y, pose, st); else drawCat(g, this.catX, c.y, st);
    g.restore();
    if (this.letter.caught) {
      if (this.data.lensCatch) this.drawLens(g, this.catX + 38, c.y - 43, 0.15, 26);
      else if (!this.art) drawLetter(g, this.catX + 44 + (pose === 'catch' ? -6 : 0), c.y - 36 - (pose === 'catch' ? 18 : 0), 0.15, this.t, false);
    }
    // Partículas
    this.parts.forEach((p) => {
      const a = 1 - p.life / p.max;
      if (p.kind === 'spark') drawSparkle(g, p.x, p.y, 4 + 3 * a, a);
      else { g.fillStyle = p.kind === 'hit' ? `rgba(201,83,59,${a})` : p.kind === 'ring' ? `rgba(255,248,230,${a})` : `rgba(169,128,79,${a * 0.8})`; g.beginPath(); g.arc(p.x, p.y, 2.5 + (1 - a) * 3, 0, Math.PI * 2); g.fill(); }
    });
    // Cuenta regresiva
    if (this.state === 'count' && this.count > 0) {
      g.fillStyle = 'rgba(15,54,52,0.35)'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff4d6'; g.font = '800 96px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(this.count), W / 2, H / 2 - 10);
    }
  }

  tile(layer, factor) {
    const g = this.g, w = layer.width, off = (this.dist * factor) % w;
    for (let x = -off; x < this.W; x += w) g.drawImage(layer.cv, x, 0, w, H);
  }

  drawObstacle(g, o) {
    if (this.art) {
      const T = this.data.theme, A = this.art;
      if (o.type === 'books') { const r = T.books.rects[o.idx || 0]; g.drawImage(A.books, r[0], r[1], r[2], r[3], o.x, GROUND - o.h + 4, o.w, o.h); return; }
      if (o.type === 'puddle') { const r = T.puddles.rects[o.idx || 0], h = (o.w * r[3]) / r[2]; g.drawImage(A.puddles, r[0], r[1], r[2], r[3], o.x, GROUND - h * 0.45, o.w, h); return; }
      const bunt = o.type === 'banner', img = bunt ? A.bunting : A.branch, r = (bunt ? T.bunting : T.branch).rects[0];
      const w = o.w * (bunt ? 1.3 : 1.35), h = (w * r[3]) / r[2], x0 = o.x + o.w / 2 - w / 2, y0 = GROUND - 34 - h;
      g.lineCap = 'round';
      if (bunt) { g.strokeStyle = '#3b2a17'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + w * 0.03, y0 + h * 0.06); g.lineTo(x0 - 26, -10); g.moveTo(x0 + w * 0.96, y0 + h * 0.06); g.lineTo(x0 + w + 26, -10); g.stroke(); }
      else { g.strokeStyle = '#3f5a2e'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x0 + w * 0.97, y0 + h * 0.08); g.bezierCurveTo(x0 + w + 18, y0 - 20, x0 + w - 6, y0 - 70, x0 + w + 22, -10); g.stroke(); g.fillStyle = '#4f7a3c'; for (let k = 1; k < 4; k++) { const ly = y0 - k * 26; g.beginPath(); g.ellipse(x0 + w + 8 + (k % 2) * 8, ly, 6, 3.5, 0.6, 0, Math.PI * 2); g.fill(); } }
      g.drawImage(img, r[0], r[1], r[2], r[3], x0, y0, w, h);
      return;
    }
    if (o.type === 'books') {
      let y = GROUND;
      o.stack.forEach((b) => {
        y -= b.h;
        g.fillStyle = b.c; g.fillRect(o.x + (o.w - b.w) / 2 + b.dx, y, b.w, b.h);
        g.fillStyle = '#f3ead2'; g.fillRect(o.x + (o.w - b.w) / 2 + b.dx + b.w - 6, y + 2, 4, b.h - 4);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(o.x + (o.w - b.w) / 2 + b.dx + 6, y + b.h / 2 - 1, b.w - 16, 2);
      });
    } else if (o.type === 'puddle') {
      const gr = g.createLinearGradient(0, GROUND - 6, 0, GROUND + 8); gr.addColorStop(0, '#9fd3e0'); gr.addColorStop(1, '#4f8ea3');
      g.fillStyle = gr; g.beginPath(); g.ellipse(o.x + o.w / 2, GROUND + 3, o.w / 2, 8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.beginPath();
      const r = 8 + ((this.t * 14) % 14); g.ellipse(o.x + o.w / 2, GROUND + 2, r, r * 0.25, 0, 0, Math.PI * 2); g.stroke();
    } else if (o.type === 'banner') {
      const top = GROUND - 128, bottom = GROUND - 36;
      g.strokeStyle = '#3b2a17'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(o.x - 30, -10); g.lineTo(o.x, top); g.quadraticCurveTo(o.x + o.w / 2, top + 22, o.x + o.w, top); g.lineTo(o.x + o.w + 30, -10); g.stroke();
      const cols = ['#c9533b', '#e2b04f', '#2f7d6f', '#5d86a8'];
      for (let i = 0; i < 5; i++) {
        const fx = o.x + 6 + i * ((o.w - 12) / 4), fy = top + Math.sin((i / 4) * Math.PI) * 11 - 1, sway = Math.sin(this.t * 6 + i) * 3;
        g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(fx - 10, fy); g.lineTo(fx + 10, fy); g.lineTo(fx + sway, bottom - (i % 2) * 6); g.closePath(); g.fill();
      }
    } else if (o.type === 'branch') {
      const bottom = GROUND - 36;
      g.strokeStyle = '#5c3a1f'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(o.x + o.w + 40, -10); g.quadraticCurveTo(o.x + o.w, GROUND - 120, o.x, GROUND - 92); g.stroke();
      g.fillStyle = '#2f6b4f';
      for (let i = 0; i < 7; i++) { const lx = o.x + 4 + i * 12, ly = GROUND - 96 + (i % 3) * 8 + Math.sin(this.t * 3 + i) * 2; g.beginPath(); g.ellipse(lx, ly + 20, 9, 22 + (i % 2) * 6, 0.2, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#3d8560'; g.beginPath(); g.ellipse(o.x + 40, bottom - 8, 26, 10, 0, 0, Math.PI * 2); g.fill();
    }
  }

  hud() {
    if (this.catchHint && this.catchHint.textContent !== this.lensHint) {
      this.catchHint.textContent = this.lensHint;
      this.catchHint.hidden = !this.lensHint;
    }
    const pct = Math.round(this.progress);
    if (pct !== this.shown.pct) {
      this.shown.pct = pct;
      this.fill.style.transform = `scaleX(${pct / 100})`;
      this.pct.textContent = pct + ' %';
      this.track.setAttribute('aria-valuenow', pct);
    }
    if (this.jarEl && this.jar !== this.shown.jar) {
      this.shown.jar = this.jar;
      [...this.jarEl.children].forEach((d, i) => d.classList.toggle('is-full', i < this.jar));
      this.jarEl.setAttribute('aria-label', `Galletas para recuperar una vida: ${this.jar} de 3`);
    }
    if (this.lives !== this.shown.lives) {
      if (this.lifeFx && this.lives > this.shown.lives) { const el = this.lifeEls[this.lives - 1]; if (el?.animate && !this.api.reduced()) el.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' }); }
      this.lifeFx = false;
      this.shown.lives = this.lives;
      this.lifeEls.forEach((el, i) => el.classList.toggle('is-lost', i >= this.lives));
    }
    const b = this.boost > 0;
    if (b !== this.shown.boost) { this.shown.boost = b; this.track.classList.toggle('is-boost', b); }
  }
}

export default {
  render,
  // api: { sfx, ui, announce, reduced, onWin(stats) → { xp } }
  // opts.fresh: se llegó desde otra pestaña → la persecución empieza de cero.
  mount(root, data, api, opts = {}) {
    if (game?.data !== data) { game?.destroy(); game = new Runner(api, data); }
    else if (opts.fresh) game.restartIntro();
    game.api = api;
    if (location.search.includes('debug')) window.__a005runner = game; // solo para pruebas automáticas
    game.attach(root);
  },
};
