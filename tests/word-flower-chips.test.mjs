// Tests de la deducción compacta (Task 8): chips de respuestas persistentes y
// layout de 2 columnas cuando la palabra está completa. Sin DOM: ui.js es puro
// (solo importa icons.js) y mission-01.js es data, como ya hace route-config.
// `node tests/word-flower-chips.test.mjs` desde la raíz del repo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const flowerModule = await import(pathToFileURL(`${root}/js/puzzles/word-flower.js`));
const uiModule = await import(pathToFileURL(`${root}/js/core/ui.js`));
const mission = (await import(pathToFileURL(`${root}/js/missions/mission-01.js`))).default;

const wf = flowerModule.default;
const cfg = mission.puzzles.board;

// ctx mínimo de render: m, mission, ui real, has() cerrado (sin aids en la fase palabra).
const ctx = {
  m: { solved: {}, seen: [] },
  mission,
  ui: uiModule,
  has: () => false,
};
const id = 'board';

// Letras base sin tilde de «FILTRACIÓN»
const WORD = [...new Set(cfg.word.split('').map((ch) => ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()))];

const count = (html, re) => (html.match(re) || []).length;

let failures = 0;
function step(name, fn) {
  try { fn(); console.log(`ok  ${name}`); }
  catch (err) { failures += 1; console.error(`FAIL ${name}\n  ${err.message}`); }
}

// 1 · Fase palabra (incompleta): una sola columna, sin grid, sin chips.
step('fase palabra: una columna, sin chips', () => {
  const st = { ...wf.init(), guessed: ['F', 'I'] };
  const html = wf.render(ctx, cfg, st, id);
  assert.ok(html.includes('wf__top'));
  assert.ok(!html.includes('wf__grid'), 'no debe haber grid en la fase palabra');
  assert.ok(!html.includes('wf__chips'), 'no debe haber chips sin respuestas confirmadas');
  assert.ok(!html.includes('wf__check'), 'los checks no aparecen antes de completar la palabra');
});

// 2 · Completada con «quién» contestada: grid 2 columnas, 1 chip, checks a la derecha.
step('palabra completa: grid 2 columnas y chip de «quién»', () => {
  const st = { ...wf.init(), guessed: [...WORD], check: 1, picks: { who: 1 } };
  const html = wf.render(ctx, cfg, st, id);
  assert.ok(html.includes('<div class="wf__grid">'));
  assert.ok(html.includes('wf__colA') && html.includes('wf__colB'));
  const colA = html.split('wf__colA')[1].split('</div></div>')[0];
  assert.ok(colA.includes('wf__stage'), 'la flor vive en colA');
  assert.ok(!colA.includes('wf__check'), 'los checks no viven en colA');
  const colB = html.split('wf__colB')[1];
  assert.ok(colB.includes('¿Quién autorizó el traslado') && colB.includes('¿Fue un robo'), 'los checks están en colB');
  assert.equal(count(html, /class="wf__chip is-ok"/g), 1);
  assert.ok(html.includes('aria-label="Respuestas confirmadas"'));
  assert.ok(html.includes('role="list"') && html.includes('role="listitem"'));
  assert.ok(html.includes('Inés, la restauradora'), 'el chip lleva la opción correcta');
});

// 3 · Avanzar al check de pruebas: los chips previos NO desaparecen.
step('persistencia: chips de quién y robo siguen al abrir pruebas', () => {
  const st = { ...wf.init(), guessed: [...WORD], check: 2, picks: { who: 1, theft: 1 } };
  const html = wf.render(ctx, cfg, st, id);
  assert.equal(count(html, /class="wf__chip is-ok"/g), 2);
  const chips = html.split('wf__chips')[1].split('</div>')[0];
  assert.ok(chips.includes('Inés, la restauradora') && chips.includes('No: lo trasladó para protegerlo del agua'));
  assert.ok(html.includes('Presentar estas pruebas'), 'el check de pruebas está abierto');
});

// 4 · Confirmadas las pruebas: un chip con los códigos «E05 + E06».
step('chip de pruebas: códigos de evidencia sumados', () => {
  const st = { ...wf.init(), guessed: [...WORD], check: 3, picks: { who: 1, theft: 1 }, proofs2: ['order', 'book'] };
  const html = wf.render(ctx, cfg, st, id);
  assert.equal(count(html, /class="wf__chip is-ok"/g), 3);
  const chips = html.split('wf__chips')[1].split('</div>')[0];
  assert.ok(chips.includes('E05 + E06'), 'los códigos van juntos en un chip');
});

// 5 · Reingreso a un caso ya resuelto (fix): 3 chips y todo marcado hecho.
step('reingreso resuelto: fix() deja los 3 chips y checks cerrados', () => {
  const st = wf.fix(undefined, cfg, true);
  const html = wf.render(ctx, cfg, st, id);
  assert.equal(count(html, /class="wf__chip is-ok"/g), 3);
  assert.equal(count(html, /wf__check is-done/g), 3);
  assert.ok(html.includes('E05 + E06'));
});

// 6 · CSS: reglas del contrato presentes (grid, colA compacta, chips, media 899).
step('CSS del contrato: grid, flor compacta, chips y media query', () => {
  const css = readFileSync(`${root}/styles-050.css`, 'utf8');
  assert.ok(css.includes('grid-template-columns: minmax(0,4fr) minmax(0,6fr)'), '.wf__grid 4fr/6fr');
  assert.ok(/\.wf__grid \{ display: block/.test(css), 'media query apila el grid');
  assert.ok(/\.wf__grid \.wf__flower \{ width: min\(300px, 70%\)/.test(css), 'flor grande en móvil apilado');
  assert.ok(/\.wf__grid \.wf__flower \{ width: min\(220px, 60%\)/.test(css), 'flor compacta en colA');
  assert.ok(css.includes('.wf__chips') && css.includes('.wf__chip'), 'chips con estilo');
});

if (failures) { console.error(`\n${failures} test(s) falló/fallaron`); process.exit(1); }
console.log('\nTodos los tests de word-flower-chips pasaron.');
