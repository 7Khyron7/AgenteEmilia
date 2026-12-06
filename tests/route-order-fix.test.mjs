// Tests de la migración de «Ordena la orden de conservación» (route-order.js fix):
// saves de la web 0.8.13 (sin skipTo ni complete) y del cambio a carpeta viva (order sin exec).
// Sin DOM, sin dependencias: `node tests/route-order-fix.test.mjs` desde cualquier carpeta
// (las rutas se resuelven con import.meta.url, nunca relativas al CWD).
// La misión y el tablero son los reales (mission-01.js) para que el test no pueda desviarse
// del juego: ruta cfg = mission.puzzles.ruta, env = { mission }.
import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';

const routeOrderURL = pathToFileURL(fileURLToPath(new URL('../js/puzzles/route-order.js', import.meta.url)));
const missionURL = pathToFileURL(fileURLToPath(new URL('../js/missions/mission-01.js', import.meta.url)));
const routeOrder = (await import(routeOrderURL)).default;
const mission = (await import(missionURL)).default;

const RUTA = mission.puzzles.ruta;          // cfg del reto (execBoard: 'maze', tiras t1..t6)
assert.ok(RUTA, 'mission.puzzles.ruta debe existir');
assert.equal(RUTA.execBoard, 'maze');
assert.equal(RUTA.tiras.length, 6);
const ORDER = ['t1', 't2', 't3', 't4', 't5', 't6'];
const PARTIAL = ['t1', 't2', 't3'];         // paseo legítimo a medias (7 huellas: 3+2+2)
const env = { mission };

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

// (a) Save 0.8.13 con tiras colocadas y NUNCA ejecutadas (exec:null): la acción fue de 0.8.13,
// no hay nada que animar → fix reconstruye un paseo que concluye INSTANTÁNEO al montar
// (skipTo = footprints.length, cursor 0, fase playing). Y es idempotente: main.js llama fix 2×.
step('(a) order completa sin exec → paseo concluyente, idempotente a la 2ª llamada', () => {
  const st = { intro: true, order: [...ORDER], pool: [], exec: null, reopened: false };
  const out = routeOrder.fix(st, RUTA, false, env);
  assert.equal(out, st);
  assert.ok(st.exec, 'fix debe reconstruir st.exec');
  assert.equal(st.exec.phase, 'playing');
  assert.equal(st.exec.cursor, 0);
  assert.ok(st.exec.footprints.length > 0, 'el paseo reconstruido lleva huellas');
  assert.equal(st.exec.skipTo, st.exec.footprints.length);
  assert.equal(st.exec.complete, true);
  assert.equal(st.exec.result.status, 'goal');
  const snap = JSON.parse(JSON.stringify(st.exec));
  routeOrder.fix(st, RUTA, false, env);      // 2ª llamada: no cambia nada
  assert.deepEqual(st.exec, snap);
});

// (b) Paseo guardado antes del primer tick: exec con cursor 0 y SIN skipTo (shape 0.8.13).
// Concluye instantáneo al montar: skipTo = footprints.length y complete derivada del order.
step('(b) exec cursor 0 sin skipTo (shape 0.8.13) → skipTo completo y complete derivada', () => {
  const seed = { order: [...ORDER], exec: null };
  routeOrder.fix(seed, RUTA, false, env);
  const legacy = JSON.parse(JSON.stringify(seed.exec));
  delete legacy.skipTo;
  delete legacy.complete;                    // shape 0.8.13: ni skipTo ni complete
  const st = { order: [...ORDER], exec: legacy };
  routeOrder.fix(st, RUTA, false, env);
  assert.equal(st.exec.complete, true);
  assert.equal(st.exec.skipTo, st.exec.footprints.length);
  assert.equal(st.exec.cursor, 0);
});

// (c) Paseo EN CURSO (cursor > 0): el skip() existente ya bastaba → fix NO toca skipTo
// y complete sí se deriva del largo de la orden (3 de 6 ⇒ false).
step('(c) exec en curso cursor 3 → skipTo intacto, complete derivada (false)', () => {
  const seed = { order: [...PARTIAL], exec: null };
  routeOrder.fix(seed, RUTA, false, env);
  assert.ok(seed.exec.footprints.length >= 3, 't1+t2+t3 llevan al menos 3 huellas');
  const running = JSON.parse(JSON.stringify(seed.exec));
  running.cursor = 3;
  delete running.skipTo;
  delete running.complete;
  const st = { order: [...PARTIAL], exec: running };
  routeOrder.fix(st, RUTA, false, env);
  assert.ok(st.exec.skipTo == null, 'fix no debe poner skipTo con cursor > 0');
  assert.equal(st.exec.complete, false);
  assert.equal(st.exec.cursor, 3);
});

// (d) Si el reto está resuelto, no se toca nada (recap, legacy y XP quedan intactos): early return.
step('(d) solved:true ⇒ st intacto (early return)', () => {
  const st = { intro: true, order: [...ORDER], pool: [], exec: null, reopened: false };
  const snapshot = JSON.parse(JSON.stringify(st));
  routeOrder.fix(st, RUTA, true, env);
  assert.deepEqual(st, snapshot);
  assert.equal(st.exec, null);
  // Idem con exec ya montado: tampoco se toca.
  const st2 = { order: [...ORDER], exec: { cursor: 2, phase: 'playing' } };
  const snap2 = JSON.parse(JSON.stringify(st2));
  routeOrder.fix(st2, RUTA, true, env);
  assert.deepEqual(st2, snap2);
});

if (failures > 0) {
  console.log(`\n${failures} paso(s) fallaron`);
  process.exit(1);
}
console.log('\ntodos los pasos en verde');
