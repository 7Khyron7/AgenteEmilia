// Cucho 02 · ¡Atrapa el lente!
// Minijuego de carrera lateral sobre los tejados de Puerto Bruma (puente del Caso 03 hacia el Caso 04).
// Textos y ajustes; el motor está en js/puzzles/cucho-runner.js (misso forma que flash-01.js).

export default {
  id: 'r02',
  title: 'Cucho 02: ¡Atrapa el lente!',
  short: '¡Atrapa el lente!',
  requires: 'm03',                       // se desbloquea al resolver el Caso 03
  lockedText: 'Se desbloquea al resolver el Caso 03.',
  teaser: 'El cuervo del nido de la torre se llevó la lente ámbar de la brújula: le brillaba como un pequeño tesoro. ¡Cucho lo persigue por los tejados del casco antiguo!',
  xp: 30,
  art: { card: './assets/flash/r02/badge.webp', win: './assets/flash/r02/win.webp' },

  // Escena de apertura (video de Google Flow silenciado; los diálogos van como globos de cómic).
  // ⚠️ Ajustar at/to tras ver el video completo (duración: 8 s).
  cinema: {
    intro: './assets/video/r02-intro.mp4', label: 'El cuervo se lleva la lente',
    lines: [
      { at: 0.4, to: 2.2, who: 'Cucho', portrait: 'cucho', mood: 'curioso', text: '¡Miau! ¡El cuervo del nido se llevó la lente de la brújula!', x: 6, y: 7, tail: 'right' },
      { at: 2.4, to: 3.6, who: 'Emilia', portrait: 'emi', mood: 'curiosa', text: '¡El lente le brillaba como un pequeño tesoro!', x: 58, y: 8, tail: 'left' },
      { at: 3.8, to: 5.2, who: 'Emilia', portrait: 'emi', mood: 'determinada', text: '¡Cucho, síguelo por los tejados!', x: 4, y: 6, tail: 'down' },
      { at: 5.4, to: 7.0, who: 'Cucho', portrait: 'cucho', mood: 'jugueton', text: '¡Voy volando… digo, saltando! ¡Miau!', x: 46, y: 40, tail: 'down', cat: true },
    ],
    sounds: [{ at: 0.4, sfx: 'slide' }, { at: 3.8, sfx: 'slide' }],
  },

  // Escenario (tejados y pasarelas del casco antiguo, procesados de Google Flow).
  // El panorama usa solo la mitad original del WebP espejado; fachadas y suelo se repiten.
  theme: {
    base: './assets/flash/r02/',
    v: '001',                                                        // cambia al regenerar imágenes
    far: { src: 'far.webp', panoramaFraction: 0.5 },                // bahía: torre del reloj, invernadero, puerto
    mid: { src: 'mid.webp', parallax: 0.32, height: 175, softenSeam: true },
    ground: { src: 'ground.webp', height: 128, top: -64 },          // el borde de madera está a media altura del sprite
    // Cucho: misma hoja y reposo del r01 (se copian al procesar).
    cat: {
      src: 'cat.webp', cell: [444, 239], cols: 12, height: 79, bodyX: 0.636,
      frames: ["run0", "run1", "run2", "run3", "run4", "run5", "run6", "run7", "run8", "run9", "jump0", "jump1", "jump2", "jump3", "jump4", "slide0", "slide1", "slide2", "catch0", "catch1", "catch2", "catch3", "catch4", "catch5", "catch6", "catch7", "catch8", "catch9", "catch10", "land0", "land1", "land2", "land3", "land4", "land5", "land6", "land7", "land8", "land9", "hurt0", "hurt1", "hurt2", "hurt3", "hurt4", "dizzy0", "dizzy1", "dizzy2", "dizzy3", "dizzy4", "dizzy5", "idle0"],
    },
    rest: { src: 'rest.webp', cell: [443, 262], cols: 10, count: 38, fps: 10, height: 87, bodyX: 0.352 },
    // Obstáculos del tejado: libros→[chimenea, geranio, pila de tejas] (saltar),
    // charcos→[paloma dormida ×2] (saltar), buntin/branch→el tendido de ropa (agacharse).
    books: { src: 'obstacles.webp', rects: [[107, 68, 228, 327], [451, 66, 266, 327], [283, 508, 395, 165]] },
    puddles: { src: 'obstacles.webp', rects: [[855, 533, 203, 127], [855, 533, 203, 127]] },
    bunting: { src: 'obstacles.webp', rects: [[819, 59, 486, 342]] },
    branch: { src: 'obstacles.webp', rects: [[897, 88, 374, 292]] },
    cookies: { src: 'cookies.webp', rects: [[0, 0, 65, 64], [69, 0, 71, 64], [144, 0, 72, 64], [220, 0, 62, 64]] },
    maps: { src: 'crow.webp', rects: [[0, 0, 459, 384], [459, 0, 459, 384], [0, 384, 459, 384], [459, 384, 459, 384]] }, // 4 poses de vuelo; la de soltar vive en drop.webp
    crowDrop: { src: 'drop.webp', rects: [[0, 0, 574, 533]] },       // momento de la suelta (lente hacia abajo)
    lens: { src: 'lens.webp' },
  },

  lensCatch: true,

  intro: [
    { who: 'emi', mood: 'curiosa', img: './assets/cast/emi-curiosa.webp', pos: '62% 40%', ar: 1.45, text: 'Al bajar de la torre, el cuervo del nido juntó la lente ámbar con su pico: le brillaba como un pequeño tesoro. ¡La brújula la necesita, Cucho!' },
    { who: 'cucho', mood: 'jugueton', img: './assets/cast/cucho-asoma-hd.webp', pos: '50% 40%', text: '¡Miau! Salto chimeneas y macetas, me agacho bajo el tenderete y sigo las migas doradas por las pasarelas de los tejados.' },
  ],
  howto: [
    ['arrow-up', 'Saltar', 'Toca la pantalla, el botón Saltar, Espacio o la flecha arriba. Tócalo otra vez en el aire para un doble salto.'],
    ['arrow-down', 'Agacharse', 'Desliza hacia abajo, mantén el botón Agacharse o la flecha abajo.'],
    ['circle', 'Atrapar el lente', 'Cuando el cuervo abra el pico, salta para atrapar el lente antes de que caiga por el borde.'],
    ['sparkle', 'Galletas doradas', 'Te dan un impulso y acercan a Cucho a la pista. ¡Cada 3 galletas recuperas una vida!'],
    ['magnifying-glass', 'Modo práctica', 'Cada vez que vuelves a ganar, Cucho te da una carga de Intuición para las inspecciones (máximo 3).'],
  ],

  win: {
    title: '¡Lente recuperado!',
    text: 'Cerca del invernadero, el cuervo abrió el pico y Cucho atrapó el lente antes de que cayera del tejado. Emilia vuelve a encajarlo en la brújula: lista para leer el vitral. Y cerquita, entre los setos, Julián sigue dando vueltas sin camino marcado…',
    say: { who: 'emi', mood: 'feliz', text: '¡Bien hecho, Cucho! El cuervo se alejó hacia los árboles del jardín y el lente volvió a su lugar en la brújula. Ahora, ¡rumbo al invernadero (Caso 04)!' },
  },
  lose: {
    title: '¡Casi!',
    text: 'El cuervo voló más rápido esta vez entre las chimeneas. Cucho ya conoce los tejados: cada intento es más fácil.',
  },

  // Ajustes del juego (unidades del mundo: 360 de alto). Mismas reglas del r01.
  tuning: {
    seconds: 45,
    lives: 3,
    cookiesPerLife: 3,
    hitPenalty: 8,
    cookieBonus: 5,
    boostSeconds: 2.2,
    baseSpeed: 330,
    maxSpeed: 470,
  },
};
