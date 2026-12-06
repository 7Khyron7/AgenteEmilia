// Tests de configuración del Caso 01 (mission-01.js, data pura). Sin DOM, sin dependencias:
// `node tests/route-config.test.mjs` desde la raíz del repo (o desde cualquier carpeta:
// las rutas se resuelven con import.meta.url, nunca relativas al CWD).
// Garantiza que las tiras y los textos de la ruta no dependen de etiquetas «Desde…»:
// el plano es el juez, y el «desde» solo puede aparecer como prosa española (minúscula).
import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';

const missionURL = pathToFileURL(fileURLToPath(new URL('../js/missions/mission-01.js', import.meta.url)));
const mission = (await import(missionURL)).default;

// Literales de las viejas TAGS (patrón etiqueta con mayúscula). La palabra «desde»
// minúscula como prose sigue permitida; lo prohibido son las etiquetas de punto de partida.
const FORBIDDEN = ['Desde la entrada A9', 'Desde A6', 'Desde C6', 'Desde C4', 'Desde F4', 'Desde F2'];

const ruta = mission.puzzles.ruta;

const campos = [
  ruta.guide,
  ruta.executing,
  ruta.reorderNote,
  ruta.truco.summary,
  ruta.truco.text,
  ...ruta.hints,
  ...ruta.coach.prompts.map((p) => p[0]),
  ...ruta.coach.prompts.map((p) => p[1]),
];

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

// (a) Las tiras son puras: sin prop tag (id/from/dir/count/to/text).
step('(a) ninguna tira lleva prop tag', () => {
  assert.equal(ruta.tiras.length, 6);
  for (const t of ruta.tiras) {
    assert.ok(!('tag' in t), `la tira ${t.id} aún lleva tag`);
  }
});

// (b) Los textos de la ruta no contienen ninguna etiqueta «Desde…» de las viejas TAGS.
step('(b) textos de ruta sin etiquetas «Desde…»', () => {
  const all = campos.join('\n');
  for (const literal of FORBIDDEN) {
    assert.ok(!all.includes(literal), `el texto de ruta aún contiene «${literal}»`);
  }
});

// (c) exec del maze: fuera las claves de contraste (matchOk/contrast/announce*).
step('(c) maze.texts.exec sin claves de contraste', () => {
  const exec = mission.puzzles.maze.texts.exec;
  assert.ok(exec, 'falta maze.texts.exec');
  for (const k of ['matchOk', 'contrast', 'announce', 'announceSuffix']) {
    assert.ok(!(k in exec), `exec aún tiene la clave ${k}`);
  }
});

// (d) E05: habla del archivo de resguardo, sin «punto de partida».
step('(d) evidence.order.text con «resguardo» y sin «punto de partida»', () => {
  const text = mission.evidence.order.text;
  assert.ok(text.includes('resguardo'), 'E05 no menciona el archivo de resguardo');
  assert.ok(!text.includes('punto de partida'), 'E05 aún dice «punto de partida»');
});

if (failures > 0) {
  console.log(`\n${failures} paso(s) fallaron`);
  process.exit(1);
}
console.log('\ntodos los pasos en verde');
