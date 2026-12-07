// Test de configuración de Cucho 02 «¡Atrapa el lente!»: la data del flash apunta a
// archivos que existen y los rects caen dentro de las imágenes. Node puro, sin DOM.
import assert from 'node:assert';

const url = (p) => new URL(p, import.meta.url);
const { default: f2 } = await import(url('../js/missions/flash-02.js'));
const f01 = await import(url('../js/missions/flash-01.js'));

// forma mínima igual a flash-01
for (const k of ['id', 'title', 'teaser', 'requires', 'art', 'cinema', 'theme', 'intro', 'howto', 'win', 'lose', 'tuning', 'xp']) {
  assert.ok(f2[k] !== undefined, `falta ${k} en flash-02`);
}
assert.equal(f2.id, 'r02');
assert.equal(f2.requires, 'm03');

// archivos referenciados existen
import { fileURLToPath } from 'node:url';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exists = (rel) => existsSync(path.join(repo, rel));
assert.ok(exists(f2.art.card), `no existe ${f2.art.card}`);
assert.ok(exists(f2.art.win), `no existe ${f2.art.win}`);
const refs = [f2.cinema.intro, f2.theme.base, f2.theme.far.src, f2.theme.mid.src, f2.theme.ground.src, f2.theme.cat.src, f2.theme.rest.src, f2.theme.cookies.src].map((p) => (p.startsWith('./') ? p : f2.theme.base + p));
for (const sheet of ['books', 'puddles', 'bunting', 'branch', 'maps']) {
  refs.push(f2.theme.base + f2.theme[sheet].src);
}
for (const p of refs) assert.ok(exists(p), `no existe "${p}" referido por flash-02`);
assert.ok(exists(f2.theme.base + f2.theme.crowDrop.src), 'no existe drop.webp (crowDrop)');
assert.ok(exists(f2.theme.base + f2.theme.lens.src), 'no existe el sprite del lente');
assert.equal(f2.lensCatch, true);
assert.equal(f01.default.lensCatch, undefined);

// rects dentro de los límites de las hojas (tamaños conocidos del procesado)
const dims = { 'obstacles.webp': [1376, 768], 'crow.webp': [1376, 768] };
const inside = (srcKey, rects) => {
  const src = f2.theme[srcKey].src;
  const [W, H] = dims[src];
  rects.forEach((r, i) => {
    assert.ok(r[0] + r[2] <= W && r[1] + r[3] <= H, `rect ${i} de ${srcKey} sale de la imagen ${src}: ${r}`);
  });
};
for (const k of ['books', 'puddles', 'bunting', 'branch']) inside(k, f2.theme[k].rects);
inside('maps', f2.theme.maps.rects);

// 4 rects de vuelo del cuervo (el motor cicla %len) y ninguna pose de «suelte» en el ciclo
assert.equal(f2.theme.maps.rects.length, 4);
assert.ok(!f2.theme.crowDrop.rects.some((r) => r[0] >= 918 && r[1] >= 384), 'el ciclo no debe incluir la pose de suelte');

// la medalla del desafío apunta al badge del r02 y el nodo del tablero existe
const { board: seasonBoard, boardOrder: boardOrderRaw } = await import(url('../js/missions/index.js'));
assert.ok(seasonBoard.nodes.r02?.ready, 'el nodo r02 del tablero debe estar ready');
assert.equal(seasonBoard.nodes.r02.view, 'relampago02');
assert.ok(exists(seasonBoard.nodes.r02.art), `no existe ${seasonBoard.nodes.r02.art}`);
const boardOrder2 = boardOrderRaw;
assert.equal(boardOrder2.indexOf('r02') - 1, boardOrder2.indexOf('m03'), 'r02 se abre tras el Caso 03');

// el sw.js lista los nuevos archivos
const sw = await import(url('node:fs')).then((fs) => fs.readFileSync(fileURLToPath(url('../sw.js')), 'utf8'));
for (const p of ['./js/missions/flash-02.js', './assets/flash/r02/far.webp', './assets/flash/r02/crow.webp', './assets/flash/r02/lens.webp', './assets/flash/r02/obstacles.webp', './assets/flash/r02/win.webp', './assets/flash/r02/badge.webp']) {
  assert.ok(sw.includes(`'${p}'`), `sw.js no lista ${p}`);
}
assert.ok(/CACHE = 'agencia005-web-097'/.test(sw), 'cache 097 en sw.js');

// cat/rest/cookies reusados del r01 son copias (existe el archivo en r02)
for (const p of ['cat.webp', 'rest.webp', 'cookies.webp']) assert.ok(exists('./assets/flash/r02/' + p), `falta copia ${p} en r02`);
// compat con flash-01 intacto
assert.equal(f01.default.id, 'r01');
console.log('OK flash-r02: 24 asserts');
