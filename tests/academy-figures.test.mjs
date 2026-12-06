// Tests puros de las figuras didácticas de la Academia (academy.js). Sin DOM, sin
// dependencias: `node tests/academy-figures.test.mjs` desde la raíz del repo (o desde
// cualquier carpeta: la ruta se resuelve con import.meta.url, nunca relativa al CWD).
// academy.js es data/HTML puro (sin imports ni DOM), así que se importa directo.
import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';

const academyURL = pathToFileURL(fileURLToPath(new URL('../js/content/academy.js', import.meta.url)));
const academy = await import(academyURL);

const FIGURE_SET = ['observe', 'time', 'cipher', 'map', 'proof'];

// Markup que la propia figura controla: aquí se fijan las cadenas exactas que
// distinguen la versión revelada de la base (anti-spoiler).
const MARK_C3 = '<mark><strong>C</strong>3</mark>';
const MARK_A1 = '<mark><strong>A</strong>1</mark>';
const MARK_O15 = '<mark><strong>O</strong>15</mark>';
const ARROW_CLASS = 'map-arrow';
const REVEAL_CLASS = 'map-reveal';
const ARROW_RED = '#c03a2b';
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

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

// (a) Cada lección del Caso 01 declara su figura dentro del conjunto conocido.
step('lessonsM01: cada lección tiene figure del conjunto {observe,time,cipher,map,proof}', () => {
  assert.ok(academy.academies.m01.lessons.length >= 5);
  for (const l of academy.academies.m01.lessons) {
    assert.ok(FIGURE_SET.includes(l.figure), `lección ${l.id} con figure raro: ${JSON.stringify(l.figure)}`);
  }
  const byId = Object.fromEntries(academy.academies.m01.lessons.map((l) => [l.id, l.figure]));
  assert.equal(byId.observe, 'observe');
  assert.equal(byId.time, 'time');
  assert.equal(byId.cipher, 'cipher');
  assert.equal(byId.map, 'map');
  assert.equal(byId.proof, 'proof');
});

// (a) Las 4 funciones nuevas devuelven texto no vacío, sin «undefined» ni «NaN».
step('figuras: string no vacío, sin undefined/NaN (base y revelada)', () => {
  const calls = [
    ['timeFigure', () => academy.timeFigure()],
    ['cipherFigure', (r) => academy.cipherFigure(r)],
    ['mapFigure', (r) => academy.mapFigure(r)],
    ['proofFigure', () => academy.proofFigure()],
  ];
  for (const [name, call] of calls) {
    assert.equal(typeof call, 'function', `${name} no está exportada`);
    for (const revealed of [false, true]) {
      const out = call(revealed);
      assert.equal(typeof out, 'string', `${name}(${revealed}) no es string`);
      assert.ok(out.length > 0, `${name}(${revealed}) vacío`);
      assert.ok(!out.includes('undefined'), `${name}(${revealed}) contiene «undefined»`);
      assert.ok(!out.includes('NaN'), `${name}(${revealed}) contiene «NaN»`);
    }
  }
});

// (b) Anti-spoiler del codex: la base enseña la tabla íntegra y la clave, pero ni la
// palabra ni ningún resalte; la revelada marca A(1)·C(3)·O(15) y deletrea CACAO.
step('cipherFigure(false): sin CACAO y sin <mark> en ninguna posición', () => {
  const out = academy.cipherFigure(false);
  assert.ok(!out.includes('CACAO'), 'la base delata la palabra');
  assert.ok(!out.includes('<mark'), 'la base marca letras');
  for (const c of ABC) {
    assert.ok(out.includes(`<strong>${c}</strong>`), `la base no muestra la letra ${c}`);
  }
  assert.ok(out.includes('3 · 1 · 3 · 1 · 15'), 'la base no muestra la clave');
});
step('cipherFigure(true): CACAO visible y <mark> sobre C(3)·A(1)·O(15)', () => {
  const out = academy.cipherFigure(true);
  assert.ok(out.includes('CACAO'), 'la revelada no deletrea la palabra');
  assert.ok(out.includes(MARK_C3), 'falta <mark> en C(3)');
  assert.ok(out.includes(MARK_A1), 'falta <mark> en A(1)');
  assert.ok(out.includes(MARK_O15), 'falta <mark> en O(15)');
  assert.equal((out.match(/<mark/g) || []).length, 8, 'número de resaltes inesperado (3 en la tabla + 5 en la tira de la clave)');
  assert.ok(out.includes('3 · 1 · 3 · 1 · 15'), 'la revelada debe seguir mostrando la clave');
});

// (b) Anti-spoiler del mapa: la base no destina B2 ni flecha roja; la revelada sí.
step('mapFigure(false): sin «B2», sin flecha roja, sin celda resaltada', () => {
  const out = academy.mapFigure(false);
  assert.ok(!out.includes('B2'), 'la base contiene la etiqueta B2');
  assert.ok(!out.includes(ARROW_CLASS), 'la base trae flecha');
  assert.ok(!out.includes(REVEAL_CLASS), 'la base resalta una celda');
  assert.ok(!out.includes(ARROW_RED), 'la base usa el rojo de la solución');
  assert.ok(out.includes('Este = derecha'), 'leyenda ausente en la base');
  assert.ok(out.includes('>C<'), 'Cucho (círculo con «C») ausente en la base');
});
step('mapFigure(true): etiqueta B2, flecha roja y celda resaltada', () => {
  const out = academy.mapFigure(true);
  assert.ok(out.includes('B2'), 'falta la etiqueta B2');
  assert.ok(out.includes(ARROW_CLASS), 'falta la flecha');
  assert.ok(out.includes(REVEAL_CLASS), 'falta el resalte de B2');
  assert.ok(out.includes(ARROW_RED), 'la flecha no es roja');
});

// (c) Los casos 02 y 03 no declaran figure: sus lecciones siguen tal cual.
step('m02/m03: ninguna lección define figure', () => {
  for (const caseId of ['m02', 'm03']) {
    for (const l of academy.academies[caseId].lessons) {
      assert.equal(l.figure, undefined, `lección ${l.id} (${caseId}) define figure`);
    }
  }
});

if (failures > 0) {
  console.log(`\n${failures} paso(s) fallaron`);
  process.exit(1);
}
console.log('\ntodos los pasos en verde');
