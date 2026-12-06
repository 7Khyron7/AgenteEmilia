// Registro de misiones / episodios de Agencia 005.
// Para añadir un caso: crea js/missions/mission-0X.js con la misma forma que
// mission-01.js, impórtalo aquí, ponlo en `def`, cambia `ready` a true y súmalo a sw.js.
import m01 from './mission-01.js';
import m02 from './mission-02.js';
import m03 from './mission-03.js';

export const missions = [
  { id: 'm01', number: '01', title: m01.title, ready: true, def: m01 },
  {
    id: 'm02', number: '02', title: m02.title, ready: true, def: m02,
    requires: 'r01',
    teaser: 'La llave dibujada en el cuaderno y el código 3196 apuntan a una puerta que nadie ha abierto en años.',
    lockedText: 'Atrapa el plano con Cucho para abrir este expediente.',
    img: './assets/items/key.webp',
  },
  {
    id: 'm03', number: '03', title: m03.title, ready: true, def: m03,
    requires: 'd01',
    teaser: 'La aguja de la brújula apunta a la Torre del Reloj. Julián dijo que nos veríamos ahí.',
    lockedText: 'Gana el duelo del radar para abrir este expediente.',
    img: './assets/items/brujula.webp',
  },
];

export const getMission = (id) => missions.find((x) => x.id === id);
export const isUnlocked = (entry, global) => !entry.requires || !!global.completed[entry.requires];

// ---------- Tablero de la temporada ----------
// Cada bloque es [caso, persecución de Cucho, caso]. La persecución se dibuja sobre la
// línea que separa los dos casos. Se juega en orden: cada casilla se abre al completar la anterior.
export const board = {
  title: 'Temporada 1 · Los cinco secretos',
  blocks: [
    ['m01', 'r01', 'm02'],
    ['m03', 'r02', 'm04'],
    ['m05', 'r03', 'final'],
  ],
  // Puentes entre bloques (índice del bloque después del cual van)
  bridges: { 0: 'd01' },
  nodes: {
    m01: { kind: 'case', number: '01', title: m01.title, teaser: 'Un cuaderno de Don Aurelio desapareció de la biblioteca. Papá cuenta contigo para encontrarlo.', ready: true, art: './assets/scenes/hero.webp' },
    r01: { kind: 'flash', number: '01', title: '¡Atrapa el plano!', ready: true, view: 'relampago', art: './assets/flash/r01/badge.webp' },
    m02: { kind: 'case', number: '02', title: m02.title, teaser: 'La llave dibujada y el código 3196 apuntan a una puerta que nadie abre hace años.', ready: true, art: './assets/items/key.webp' },
    m03: { kind: 'case', number: '03', title: m03.title, teaser: 'La aguja de la brújula apunta a la Torre del Reloj. Julián dijo que nos veríamos ahí…', ready: true, art: './assets/items/brujula.webp' },
    d01: { kind: 'duel', number: '01', title: 'El rastreo de la Torre', ready: true, view: 'duelo', xp: 40, art: './assets/items/brujula.webp' },
    r02: { kind: 'flash', number: '02', title: '¡Atrapa el lente!', ready: true, view: 'relampago02', art: './assets/flash/r02/badge.webp' },
    m04: { kind: 'case', number: '04', title: 'El mensaje del Invernadero', teaser: 'Un vitral, un laberinto y un mensaje que solo se ve con el lente ámbar.', ready: false, art: './assets/scenes/laberinto.webp' },
    m05: { kind: 'case', number: '05', title: 'El guardián del Faro', teaser: 'Las estrellas del calco señalan la luz del viejo faro.', ready: false },
    r03: { kind: 'flash', number: '03', title: '¡Atrapa el calco!', ready: false },
    final: { kind: 'final', number: '', title: 'La Cámara de la Brújula', ready: false, art: './assets/flash/r01/final-chest.webp' },
  },
};
export const boardOrder = board.blocks.flatMap((b, i) => (board.bridges[i] ? [...b, board.bridges[i]] : b));

// done · current (se puede jugar) · soon (abierta pero aún no publicada) · locked
export function nodeState(id, global) {
  const i = boardOrder.indexOf(id), n = board.nodes[id];
  if (global.completed[id]) return 'done';
  const open = i <= 0 || !!global.completed[boardOrder[i - 1]];
  if (!open) return 'locked';
  return n.ready ? 'current' : 'soon';
}
