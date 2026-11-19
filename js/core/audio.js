// Sonido procedural con Web Audio API: sin archivos de audio.
// El contexto se crea en el primer gesto del usuario (requisito de iOS/Chrome).
let ac = null;
let enabled = true;
let master = null;

export const setSound = (on) => { enabled = !!on; };
export const soundOn = () => enabled;

function ctx() {
  if (!enabled) return null;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); } catch (e) { ac = null; return null; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

function tone({ f = 440, to = 0, type = 'sine', at = 0, d = 0.12, v = 0.18 }) {
  const c = ctx(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.02);
}

function noise({ at = 0, d = 0.04, v = 0.12, freq = 2400, q = 0.9 }) {
  const c = ctx(); if (!c) return;
  const t = c.currentTime + at;
  const len = Math.max(1, Math.floor(c.sampleRate * d));
  const buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q; g.gain.value = v;
  src.connect(bp).connect(g).connect(master); src.start(t);
}

export const sfx = {
  // Toque suave para botones y selecciones.
  tap() { tone({ f: 520, to: 480, type: 'triangle', d: 0.05, v: 0.06 }); },
  // Clic mecánico del descifrador (tecla de máquina de escribir).
  key() { noise({ d: 0.03, v: 0.22, freq: 3200, q: 1.4 }); tone({ f: 1900, type: 'square', d: 0.018, v: 0.025 }); noise({ at: 0.035, d: 0.02, v: 0.08, freq: 1200 }); },
  // Hallazgo de pista: dos notas ascendentes.
  find() { tone({ f: 784, type: 'triangle', d: 0.14, v: 0.14 }); tone({ f: 1175, type: 'triangle', at: 0.09, d: 0.22, v: 0.14 }); },
  // Paso de Cucho en el plano.
  step() { tone({ f: 210, to: 160, type: 'sine', d: 0.07, v: 0.12 }); },
  // Choque amable contra una estantería.
  bump() { tone({ f: 140, to: 95, type: 'triangle', d: 0.14, v: 0.12 }); noise({ d: 0.05, v: 0.06, freq: 500 }); },
  // Respuesta incorrecta: suave y sin castigo.
  soft() { tone({ f: 392, to: 330, type: 'sine', d: 0.16, v: 0.08 }); },
  // Reto resuelto: arpegio.
  solve() { [523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'triangle', at: i * 0.08, d: 0.26, v: 0.13 })); },
  // Caso resuelto: fanfarria corta.
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ f, type: i > 3 ? 'sine' : 'triangle', at: i * 0.1, d: 0.36, v: 0.12 })); },
  // Apertura de panel o compartimento.
  open() { noise({ d: 0.16, v: 0.07, freq: 900, q: 0.5 }); tone({ f: 330, to: 440, type: 'sine', d: 0.14, v: 0.06 }); },

  // ----- Minijuego de carrera -----
  jump() { tone({ f: 380, to: 760, type: 'triangle', d: 0.14, v: 0.11 }); },
  doubleJump() { tone({ f: 620, to: 1240, type: 'triangle', d: 0.13, v: 0.1 }); noise({ d: 0.08, v: 0.04, freq: 4000 }); },
  slide() { noise({ d: 0.22, v: 0.09, freq: 1400, q: 0.6 }); },
  boost() { [988, 1319, 1568].forEach((f, i) => tone({ f, type: 'sine', at: i * 0.05, d: 0.16, v: 0.09 })); },
  // Onda de Intuición: barrido ascendente con brillo.
  radar() { tone({ f: 220, to: 880, type: 'sine', d: 0.5, v: 0.1 }); [1319, 1568, 2093].forEach((f, i) => tone({ f, type: 'sine', at: 0.25 + i * 0.07, d: 0.2, v: 0.05 })); },
  tick() { tone({ f: 660, type: 'square', d: 0.06, v: 0.04 }); },
  // Campana de torre: fundamental + armónicos inarmónicos, cola larga. n = 0..3 (do, mi, sol, do agudo)
  bell(n = 0) { const f = [392, 494, 587, 784][n] || 392; tone({ f, type: 'sine', d: 1.4, v: 0.16 }); tone({ f: f * 2.01, type: 'sine', d: 0.9, v: 0.06 }); tone({ f: f * 2.76, type: 'sine', d: 0.5, v: 0.035 }); tone({ f: f * 0.5, type: 'triangle', d: 1.1, v: 0.05 }); noise({ d: 0.03, v: 0.06, freq: 3000 }); },
  go() { tone({ f: 990, type: 'square', d: 0.16, v: 0.05 }); },
  // Maullido sintetizado: diente de sierra con un filtro que sube y baja.
  meow() {
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(820, t + 0.12); o.frequency.linearRampToValueAtTime(560, t + 0.42);
    f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.14); f.frequency.linearRampToValueAtTime(1000, t + 0.42);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.5);
  },
};
