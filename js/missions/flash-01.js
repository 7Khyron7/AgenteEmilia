// Cucho 01 · ¡Atrapa el plano!
// Minijuego de carrera lateral que hace de puente entre el Caso 01 y el Caso 02.
// Textos y ajustes de dificultad; el motor está en js/puzzles/cucho-runner.js.

export default {
  id: 'r01',
  title: 'Cucho 01: ¡Atrapa el plano!',
  short: '¡Atrapa el plano!',
  requires: 'm01',                       // se desbloquea al resolver el Caso 01
  lockedText: 'Se desbloquea al resolver el Caso 01.',
  teaser: 'Una ráfaga de viento se llevó el mapa de la puerta que abre la primera llave. ¡Cucho tiene que alcanzarlo!',
  xp: 30,
  art: { card: './assets/flash/r01/badge.webp', win: './assets/flash/cucho-carta.webp' },

  // Escena de apertura (Google Flow, recortada para quitar un segundo gato que aparecía a mitad del clip).
  // El audio original del clip (en inglés) se silencia; los diálogos van como globos de cómic.
  // at/to en segundos del video; x/y en % (esquina superior izquierda del globo); tail: hacia dónde apunta.
  cinema: {
    intro: './assets/video/r01-intro.mp4', label: 'El viento se lleva el mapa',
    lines: [
      { at: 0.3, to: 2.3, who: 'Emilia', text: 'Este mapa muestra la puerta que abre la primera llave…', x: 6, y: 7, tail: 'right' },
      { at: 2.5, to: 3.8, kind: 'sfx', text: '¡FIUUU!', x: 8, y: 30 },
      { at: 2.7, to: 3.9, who: 'Emilia', text: '¡Oh, no! ¡El viento!', x: 58, y: 8, tail: 'left' },
      { at: 4.0, to: 5.3, who: 'Emilia', text: '¡Cucho, atrápalo!', x: 4, y: 6, tail: 'down' },
      { at: 4.9, to: 6.4, who: 'Cucho', text: '¡Miau! ¡Voy!', x: 46, y: 40, tail: 'down', cat: true },
    ],
    sounds: [{ at: 2.5, sfx: 'slide' }, { at: 2.75, sfx: 'slide' }, { at: 4.95, sfx: 'meow' }],
  },

  // Escenario e ilustraciones (generadas con Google Flow y procesadas con fondo transparente).
  // Si alguna imagen no carga, el juego usa el dibujo vectorial de respaldo.
  theme: {
    base: './assets/flash/r01/',
    v: '065',                                                        // cambia al regenerar imágenes (evita mezclar con copias viejas en caché)
    far: { src: 'far.webp', parallax: 0.15 },                       // cielo y ciudad, alto completo
    mid: { src: 'mid.webp', parallax: 0.45, height: 175 },          // árboles y faroles
    ground: { src: 'ground.webp', height: 74, top: -14 },           // franja de suelo (top relativo al suelo)
    // Hoja en cuadrícula (12 columnas). Animaciones sacadas de los videos de Flow:
    // carrera, salto, deslizamiento, atrapar el mapa, aterrizaje con el mapa, choque, mareo y espera.
    cat: {
      src: 'cat.webp', cell: [444, 239], cols: 12, height: 79, bodyX: 0.636,
      frames: ["run0", "run1", "run2", "run3", "run4", "run5", "run6", "run7", "run8", "run9", "jump0", "jump1", "jump2", "jump3", "jump4", "slide0", "slide1", "slide2", "catch0", "catch1", "catch2", "catch3", "catch4", "catch5", "catch6", "catch7", "catch8", "catch9", "catch10", "land0", "land1", "land2", "land3", "land4", "land5", "land6", "land7", "land8", "land9", "hurt0", "hurt1", "hurt2", "hurt3", "hurt4", "dizzy0", "dizzy1", "dizzy2", "dizzy3", "dizzy4", "dizzy5", "idle0"],
    },
    // Cucho juega con el estambre, se lame la pata y se estira (pantalla de inicio, pausa y al perder).
    rest: { src: 'rest.webp', cell: [443, 262], cols: 10, count: 38, fps: 10, height: 87, bodyX: 0.352 },
    books: { src: 'books.webp', rects: [[0, 0, 230, 150], [234, 0, 205, 150], [443, 0, 166, 150]] },
    puddles: { src: 'puddles.webp', rects: [[0, 0, 187, 50], [191, 0, 301, 50]] },
    bunting: { src: 'bunting.webp', rects: [[0, 0, 453, 180]] },
    branch: { src: 'branch.webp', rects: [[0, 0, 303, 180]] },
    cookies: { src: 'cookies.webp', rects: [[0, 0, 65, 64], [69, 0, 71, 64], [144, 0, 72, 64], [220, 0, 62, 64]] },
    maps: { src: 'maps.webp', rects: [[0, 0, 137, 96], [141, 0, 120, 96], [265, 0, 84, 96], [353, 0, 83, 96]] },
  },

  intro: [
    { who: 'emi', mood: 'determinada', img: './assets/scenes/emi-viento.webp', pos: '62% 40%', ar: 1.45, text: '¡Cucho! Estaba revisando el mapa de la puerta que abre la primera llave y una ráfaga de viento se lo llevó volando. ¡Atrápalo antes de que se pierda!' },
    { who: 'cucho', mood: 'jugueton', img: './assets/cast/cucho-asoma-hd.webp', pos: '50% 40%', text: '¡Miau! Salto los libros y los charcos, me agacho bajo los banderines y como galletas doradas para ir más rápido.' },
  ],
  howto: [
    ['arrow-up', 'Saltar', 'Toca la pantalla, el botón Saltar, Espacio o la flecha arriba. Tócalo otra vez en el aire para un doble salto.'],
    ['arrow-down', 'Agacharse', 'Desliza hacia abajo, mantén el botón Agacharse o la flecha abajo.'],
    ['sparkle', 'Galletas doradas', 'Te dan un impulso y acercan a Cucho a la pista. ¡Cada 3 galletas recuperas una vida!'],
    ['magnifying-glass', 'Modo práctica', 'Cada vez que vuelves a ganar, Cucho te da una carga de Intuición para las inspecciones (máximo 3).'],
  ],

  win: {
    title: '¡Plano recuperado!',
    text: 'Cucho atrapó el mapa en el aire. Muestra una puerta antigua escondida en el jardín de la biblioteca: ahí podría encajar la primera llave.',
    say: { who: 'emi', mood: 'feliz', text: '¡Bien hecho, Cucho! Guardaré el mapa en el cuaderno. Lo necesitaremos en el Caso 02.' },
  },
  lose: {
    title: '¡Casi!',
    text: 'El viento fue más rápido esta vez. Cucho ya conoce el camino: cada intento es más fácil.',
  },

  // Ajustes del juego (unidades del mundo: 360 de alto).
  tuning: {
    seconds: 45,        // duración aproximada sin choques ni impulsos
    lives: 3,
    cookiesPerLife: 3,  // galletas para recuperar una vida
    hitPenalty: 8,      // % que gana la carta en cada choque
    cookieBonus: 5,     // % que acerca cada galleta
    boostSeconds: 2.2,
    baseSpeed: 330,
    maxSpeed: 470,
  },
};
