// Tests del motor puro de «La ruta ejecutada» (route-exec.js). Sin DOM, sin dependencias:
// `node tests/simulate-route.test.mjs` desde la raíz del repo (o desde cualquier carpeta:
// las rutas se resuelven con import.meta.url, nunca relativas al CWD).
// Los tableros y las tiras canónicos se importan de mission-01.js para que el test no
// pueda desviarse del juego real.
import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';

const routeExecURL = pathToFileURL(fileURLToPath(new URL('../js/puzzles/route-exec.js', import.meta.url)));
const missionURL = pathToFileURL(fileURLToPath(new URL('../js/missions/mission-01.js', import.meta.url)));
const { simulateRoute } = await import(routeExecURL);
const mission = (await import(missionURL)).default;

const MAZE = mission.puzzles.maze;          // cols/rows/start/goal/shelves/specials
const TIRAS = mission.puzzles.ruta.tiras;   // 6 tiras, ids t1..t6 (llevan from/tag: el motor los ignora)
assert.equal(TIRAS.length, 6);

const ORDER = ['t1', 't2', 't3', 't4', 't5', 't6'];

function permutations(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  for (let i = 0; i < arr.length; i += 1) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const p of permutations(rest)) out.push([arr[i], ...p]);
  }
  return out;
}

const FX_SET = [null, 'charco', 'raton', 'viento', 'escalera'];
const STATUS_SET = ['goal', 'incomplete', 'blocked', 'wind'];
const FRAME_STATUS = ['ok', 'blocked', 'wind'];

function checkShape(r) {
  for (const f of r.frames) {
    assert.ok(FRAME_STATUS.includes(f.status), `frame.status raro: ${f.status}`);
    assert.equal(typeof f.stripId, 'string');
    assert.ok(Number.isInteger(f.n) && f.n >= 1, `frame.n raro: ${f.n}`);
    assert.ok(Array.isArray(f.cells) && f.cells.every((c) => typeof c === 'string'));
    assert.ok(Array.isArray(f.ticks));
    // Sin «desde»: nada de expectedFrom/actualFrom/mismatch en ningún frame.
    assert.ok(!('expectedFrom' in f), 'frame lleva expectedFrom');
    assert.ok(!('actualFrom' in f), 'frame lleva actualFrom');
    assert.ok(!('mismatch' in f), 'frame lleva mismatch');
  }
  for (const fp of r.footprints) {
    assert.ok(typeof fp.cell === 'string' && /^[A-Z]\d+$/.test(fp.cell), `footprint.cell raro: ${fp.cell}`);
    assert.ok(FX_SET.includes(fp.fx), `footprint.fx fuera del conjunto: ${fp.fx}`);
    assert.equal(typeof fp.retreat, 'boolean');
  }
  assert.ok(STATUS_SET.includes(r.result.status), `result.status raro: ${r.result.status}`);
  assert.ok(typeof r.result.pos === 'string');
  assert.ok(Number.isInteger(r.result.done));
  assert.equal(typeof r.result.passedGoal, 'boolean');
  assert.ok(Array.isArray(r.result.trail) && r.result.trail.every((c) => typeof c === 'string'));
}

let failures = 0;
function step(name, fn) {
  try {
    fn();
    console.log(`ok  ${name}`);
  } catch (err) {
    failures += 1;
    console.log(`FAIL ${name}\n    ${err.message.split('\n').join('\n    ')}`);
  }
}

// 1. Determinismo: dos simulaciones del mismo input ⇒ deepEqual.
step('determinismo: dos pasadas deepEqual', () => {
  const a = simulateRoute(TIRAS, MAZE, ORDER);
  const b = simulateRoute(TIRAS, MAZE, ORDER);
  assert.deepEqual(a, b);
  assert.deepEqual(a, b); // doble pasada de frames/footprints/result
});

// 2. Ruta canónica completa (el orden del encargado).
step('ruta canónica: goal en G2, done 6, 6 frames', () => {
  const r = simulateRoute(TIRAS, MAZE, ORDER);
  assert.equal(r.result.status, 'goal');
  assert.equal(r.result.pos, 'G2');
  assert.equal(r.result.done, 6);
  assert.equal(r.frames.length, 6);
  assert.equal(r.result.passedGoal, false);
  checkShape(r);
});

// 3. Paseo parcial legítimo: una tira colocada NO es fallo, es avance.
step('paseo parcial ["t1"]: incomplete, en A6, done 1', () => {
  const r = simulateRoute(TIRAS, MAZE, ['t1']);
  assert.equal(r.result.status, 'incomplete');
  assert.equal(r.result.pos, 'A6');
  assert.equal(r.result.done, 1);
  assert.equal(r.frames.length, 1);
  assert.ok(r.frames.every((f) => f.status === 'ok'), 'ningún frame debe salir de ok');
  checkShape(r);
});

// 4. Permutaciones: las 720 órdenes posibles. El plano es el juez: cualquier orden que
// llegue a G2 vale. El número de golos se mide contra el motor, no contra un literal.
step('720 permutaciones: exactamente 12 llegan a goal', () => {
  const perms = permutations(ORDER);
  assert.equal(perms.length, 720);
  let goals = 0;
  for (const p of perms) {
    const r = simulateRoute(TIRAS, MAZE, p);
    if (r.result.status === 'goal') goals += 1;
    checkShape(r); // forma válida en las 720 órdenes (incluye specials: charco/ratón/viento/escalera)
  }
  assert.equal(goals, 12);
});

// 5. Viento con tablero mínimo propio: al pisar A3, Cucho vuelve a board.start.
step('viento (tablero mínimo): vuelve a A1', () => {
  const board2 = { cols: ['A', 'B', 'C'], rows: [1, 2, 3], start: 'A1', goal: 'C3',
    shelves: [], specials: { A3: 'viento' } };
  const tiras2 = [
    { id: 'x1', from: 'A1', dir: 'sur', count: 3, to: 'A3' },
    { id: 'x2', from: 'A3', dir: 'este', count: 2, to: 'C3' },
  ];
  const w = simulateRoute(tiras2, board2, ['x1', 'x2']);
  assert.equal(w.result.status, 'wind');
  assert.equal(w.result.pos, board2.start);
  assert.equal(w.frames[0].status, 'wind');
  assert.equal(w.frames[0].special, 'viento');
  assert.deepEqual(w.footprints, [
    { cell: 'A2', fx: null, retreat: false },
    { cell: 'A3', fx: 'viento', retreat: false },
    { cell: 'A1', fx: null, retreat: true },
  ]);
  checkShape(w);
});

// 6. Bloqueo con tablero mínimo: una estantería corta el paseo.
step('bloqueo (tablero mínimo): shelf corta con block "shelf"', () => {
  const board3 = { cols: ['A', 'B'], rows: [1, 2, 3], start: 'A1', goal: 'B3',
    shelves: ['A2'], specials: {} };
  const tiras3 = [{ id: 'y1', from: 'A1', dir: 'sur', count: 2, to: 'A3' }];
  const b = simulateRoute(tiras3, board3, ['y1']);
  assert.equal(b.result.status, 'blocked');
  assert.equal(b.result.pos, 'A1');
  assert.equal(b.result.done, 0);
  assert.equal(b.frames.length, 1);
  assert.equal(b.frames[0].status, 'blocked');
  assert.equal(b.frames[0].block, 'shelf');
  assert.equal(b.frames[0].cell, 'A2');
  checkShape(b);
});

// La canónica está entre las permutaciones que llegan: el orden del encargado no es
// el único válido, pero sí uno de ellos.
step('la canónica pertenece al conjunto de golos', () => {
  const r = simulateRoute(TIRAS, MAZE, ORDER);
  assert.equal(r.result.status, 'goal');
});

if (failures > 0) {
  console.log(`\n${failures} paso(s) fallaron`);
  process.exit(1);
}
console.log('\ntodos los pasos en verde');
