// Academia 005 · Cada caso trae su propio entrenamiento (practica lo que el caso va a pedir, sin revelar sus pistas).
// Para un caso nuevo: agrega una entrada en `academies` con su id de misión. Los id de las lecciones no deben repetirse.

function tablePicture(withKey) {
  const k = withKey ? 'a' : 'b';
  return `<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mesa de investigación, momento ${withKey ? 'A' : 'B'}">
 <defs><linearGradient id="wall${k}" x2="0" y2="1"><stop stop-color="#173d3b"/><stop offset="1" stop-color="#416763"/></linearGradient><linearGradient id="wood${k}" x2="0" y2="1"><stop stop-color="#d6a66c"/><stop offset="1" stop-color="#98633c"/></linearGradient></defs>
 <path fill="url(#wall${k})" d="M0 0h360v260H0z"/>
 <path d="M0 91h360M15 0v90M345 0v90" fill="none" stroke="#b4c9b3" opacity=".23" stroke-width="3"/>
 <rect x="124" y="14" width="112" height="60" rx="4" fill="#bd925b" stroke="#112c2d" stroke-width="3"/><rect x="132" y="22" width="96" height="44" fill="#dbe4cc"/><path d="M140 55l19-16 17 8 16-19 28 15" fill="none" stroke="#537f70" stroke-width="3"/>
 <path d="M0 94h360v166H0z" fill="url(#wood${k})"/><path d="M0 95h360M0 149h360M0 207h360" stroke="#74472f" stroke-width="2" opacity=".55"/>
 <g transform="translate(25 117) rotate(-7 65 53)"><rect x="6" y="8" width="123" height="91" rx="6" fill="#583c2b" opacity=".3"/><rect x="0" y="4" width="125" height="90" rx="4" fill="#e4d8b7" stroke="#243f3b" stroke-width="2"/><rect width="125" height="86" rx="4" fill="#145d56" stroke="#123d3b" stroke-width="3"/><path d="M13 3v80M20 13h94v61H20z" stroke="#d8b56c" stroke-width="1.5" fill="none"/><circle cx="67" cy="43" r="20" fill="none" stroke="#e6c783" stroke-width="2"/><path d="M67 18v50M42 43h50m-25-18 5 18-5 18-5-18z" fill="#e6c783" stroke="#e6c783" stroke-width="1.5"/></g>
 <g transform="translate(240 126)"><ellipse cx="38" cy="63" rx="48" ry="13" fill="#6b4932" opacity=".28"/><path d="M66 15q30-10 29 12-1 22-29 17" fill="none" stroke="#253e3d" stroke-width="15"/><path d="M66 15q30-10 29 12-1 22-29 17" fill="none" stroke="#f2e9d2" stroke-width="10"/><path d="M0 9l7 43q30 22 59 0l7-43z" fill="#f0e7ce" stroke="#253e3d" stroke-width="2.5"/><ellipse cx="36.5" cy="9" rx="36.5" ry="12" fill="#f9f3e0" stroke="#253e3d" stroke-width="2.5"/><ellipse cx="36.5" cy="10" rx="29" ry="7" fill="#805034"/><path d="M19 31h35" stroke="#4b8e82" stroke-width="4"/></g>
 ${withKey ? `<g transform="translate(178 173) rotate(24)"><circle r="15" fill="#deb65e" stroke="#775019" stroke-width="2.5"/><circle r="7" fill="#b58454" stroke="#775019" stroke-width="2"/><path d="M-4 13h8v25h10v8H4v10h-8z" fill="#e9c477" stroke="#775019" stroke-width="2"/></g>` : ''}
 </svg>`;
}

export const observationFigure = () => `<div class="compare"><figure>${tablePicture(true)}<figcaption>Imagen A · 09:00</figcaption></figure><figure>${tablePicture(false)}<figcaption>Imagen B · 09:05</figcaption></figure></div>`;

// Reloj 09:05 + cronología de tres hitos (todos datos del enunciado: no delata).
function timePicture() {
  // 12 marcas de hora (paso de 30°) entre el r=58 y el r=63 del círculo.
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return `<path d="M${(95 + Math.sin(a) * 58).toFixed(1)} ${(98 - Math.cos(a) * 58).toFixed(1)}L${(95 + Math.sin(a) * 63).toFixed(1)} ${(98 - Math.cos(a) * 63).toFixed(1)}"/>`;
  }).join('');
  // 09:05: aguja corta apuntando al 9, larga hacia el 1 (5 min).
  return `<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Reloj de agujas marcando las 09:05 junto a una cronología con tres hitos">
 <defs><linearGradient id="timeWall" x2="0" y2="1"><stop stop-color="#173d3b"/><stop offset="1" stop-color="#416763"/></linearGradient></defs>
 <path fill="url(#timeWall)" d="M0 0h360v260H0z"/>
 <circle cx="95" cy="98" r="66" fill="#f9f3e0" stroke="#d6a66c" stroke-width="7"/>
 <g stroke="#145d56" stroke-width="3">${ticks}</g>
 <g fill="#145d56" font-size="13" font-weight="800" text-anchor="middle"><text x="95" y="60">12</text><text x="138" y="103">3</text><text x="95" y="146">6</text><text x="52" y="103">9</text></g>
 <path d="M95 98H66" stroke="#145d56" stroke-width="9" stroke-linecap="round"/>
 <path d="M95 98 121 53" stroke="#173d3b" stroke-width="6" stroke-linecap="round"/>
 <circle cx="95" cy="98" r="5.5" fill="#d6a66c" stroke="#173d3b" stroke-width="2"/>
 <text x="95" y="188" text-anchor="middle" fill="#f2e9d2" font-size="16" font-weight="900">09:05</text>
 <path d="M62 212H298" stroke="#e6c783" stroke-width="3" stroke-linecap="round" opacity=".9"/>
 <circle cx="62" cy="212" r="14" fill="none" stroke="#e6c783" stroke-width="2" opacity=".6"/>
 <circle cx="62" cy="212" r="9" fill="#e6c783" stroke="#775019" stroke-width="2.5"/>
 <circle cx="190" cy="212" r="9" fill="#dbe4cc" stroke="#1c4a44" stroke-width="2.5"/>
 <circle cx="298" cy="212" r="9" fill="#dbe4cc" stroke="#1c4a44" stroke-width="2.5"/>
 <g text-anchor="middle" font-size="13" font-weight="900" fill="#e6c783"><text x="62" y="238">09:05</text><text x="190" y="238" fill="#f2e9d2">09:15</text><text x="298" y="238" fill="#f2e9d2">09:20</text></g>
 <g text-anchor="middle" font-size="12" fill="#dbe4cc"><text x="62" y="253">Cucho llega</text><text x="190" y="253">timbre</text><text x="298" y="253">Emilia abre</text></g>
 </svg>`;
}
export const timeFigure = () => timePicture();

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const cipherCode = [3, 1, 3, 1, 15]; // C·A·C·A·O: las marcas solo aparecen al revelar.

export const cipherFigure = (revealed) => {
  const marked = revealed ? new Set(cipherCode) : new Set();
  const alphabet = ABC.split('').map((c, i) => (marked.has(i + 1)
    ? `<span><mark><strong>${c}</strong>${i + 1}</mark></span>`
    : `<span><strong>${c}</strong>${i + 1}</span>`)).join('');
  const chips = cipherCode.map((n) => (marked.has(n)
    ? `<span><mark><strong>${ABC[n - 1]}</strong>${n}</mark></span>`
    : `<span><strong>${n}</strong></span>`)).join('');
  return `<div role="img" aria-label="Tabla del código A1Z26 con la clave 3 · 1 · 3 · 1 · 15${revealed ? ' resuelta' : ''}"><div class="abc-table">${chips}</div><p class="muted"><strong>${cipherCode.join(' · ')}</strong>${revealed ? ' = <strong>CACAO</strong>' : ''}</p><div class="abc-table">${alphabet}</div></div>`;
};

// Cuadrícula 3×3 estilo tablero: Cucho en A2 y leyenda; la flecha a B2 solo al revelar.
function mapPicture(revealed) {
  const cells = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const x = 80 + c * 52, y = 40 + r * 52;
      cells.push(`<rect x="${x}" y="${y}" width="52" height="52" fill="${(c + r) % 2 === 0 ? '#f7f1de' : '#e4d7b6'}" stroke="#a89a72" stroke-width="2"/>`);
    }
  }
  return `<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cuadrícula con columnas A, B, C y filas 1, 2, 3; Cucho está en la casilla A2${revealed ? ' y la flecha roja lleva a B2' : ''}">
 <rect width="360" height="260" rx="14" fill="#f6f3e2"/>
 ${cells.join('')}
 <g fill="#173d3b" font-size="15" font-weight="800" text-anchor="middle"><text x="106" y="30">A</text><text x="158" y="30">B</text><text x="210" y="30">C</text><text x="64" y="71">1</text><text x="64" y="123">2</text><text x="64" y="175">3</text></g>
 ${revealed ? `<g class="map-reveal"><rect x="135" y="95" width="46" height="46" rx="6" fill="#f3dd9d" opacity=".7" stroke="#c28e36" stroke-width="2.5"/><text x="158" y="140" text-anchor="middle" font-size="13" font-weight="900" fill="#a8382a">B2</text></g>
 <g class="map-arrow"><path d="M128 118H150" stroke="#c03a2b" stroke-width="5" stroke-linecap="round"/><path d="M160 118l-12-7v14z" fill="#c03a2b"/></g>` : ''}
 <circle cx="106" cy="118" r="17" fill="#145d56" stroke="#f2e9d2" stroke-width="3"/>
 <text x="106" y="124" text-anchor="middle" font-size="16" font-weight="900" fill="#f9f3e0">C</text>
 <text x="180" y="238" text-anchor="middle" font-size="14" font-weight="800" fill="#145d56">Este = derecha →</text>
 </svg>`;
}
export const mapFigure = (revealed) => mapPicture(revealed);

// Foto con sello de fecha (verificable) frente a bocadillo de rumor (solo impresión).
function proofPhotoPicture() {
  return `<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Foto fechada: una ventana con un reloj y el sello HOY 12:00">
 <rect width="360" height="260" rx="14" fill="#f6f3e2"/>
 <g transform="rotate(-3 180 130)"><rect x="75" y="38" width="210" height="170" fill="#fffdf7" stroke="#c9bf9d" stroke-width="2.5"/>
 <rect x="105" y="64" width="76" height="96" fill="#b9d6d2" stroke="#a2782b" stroke-width="5"/>
 <path d="M143 64.5V159.5M105.5 112h75" stroke="#a2782b" stroke-width="4"/>
 <circle cx="240" cy="104" r="24" fill="#f9f3e0" stroke="#145d56" stroke-width="4"/>
 <path d="M240 104V88" stroke="#145d56" stroke-width="4" stroke-linecap="round"/><path d="M240 104l-7-8" stroke="#145d56" stroke-width="3" stroke-linecap="round"/>
 <circle cx="240" cy="104" r="2.5" fill="#145d56"/>
 <g transform="rotate(-12 254 187)"><rect x="206" y="172" width="96" height="30" rx="6" fill="none" stroke="#c03a2b" stroke-width="3" opacity=".85"/><text x="254" y="192" text-anchor="middle" font-size="14" font-weight="900" fill="#c03a2b" opacity=".9">HOY 12:00</text></g></g>
 </svg>`;
}
function proofRumorPicture() {
  return `<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Silueta anónima con un bocadillo de rumor y signo de interrogación">
 <rect width="360" height="260" rx="14" fill="#f6f3e2"/>
 <ellipse cx="95" cy="208" rx="62" ry="12" fill="#583c2b" opacity=".2"/>
 <path d="M47 206c0-34 21-50 48-50s48 16 48 50z" fill="#145d56"/>
 <circle cx="95" cy="112" r="36" fill="#416763" stroke="#173d3b" stroke-width="2.5"/>
 <path d="M196 150 132 170 176 150z" fill="#fffdf7" stroke="#173d3b" stroke-width="3" stroke-linejoin="round"/>
 <rect x="160" y="52" width="152" height="98" rx="20" fill="#fffdf7" stroke="#173d3b" stroke-width="3"/>
 <text x="236" y="117" text-anchor="middle" font-size="44" font-weight="900" fill="#173d3b">«?»</text>
 </svg>`;
}
export const proofFigure = () => `<div class="compare"><figure>${proofPhotoPicture()}<figcaption>Foto fechada · verificable</figcaption></figure><figure>${proofRumorPicture()}<figcaption>Rumor · solo impresión</figcaption></figure></div>`;

const lessonsM01 = [
  { id: 'observe', title: 'La mirada de Emilia', skill: 'Observación', intro: 'Observa las dos imágenes de la misma mesa, tomadas en momentos diferentes. Compara los objetos y descubre qué cambió.', figure: 'observe', opts: ['Desapareció la llave', 'El libro cambió de color', 'La taza se rompió'], correct: 0, tip: 'Compara un objeto a la vez. ¿Qué aparece solo en la primera imagen?', explain: '¡Exacto! Observar significa describir cambios comprobables, sin inventar qué los causó.' },
  { id: 'time', title: 'El reloj de los hechos', skill: 'Cronología', intro: 'Un timbre suena a las 09:15. Cucho llega a las 09:05. Emilia abre la puerta a las 09:20. ¿Qué ocurrió primero?', opts: ['El timbre', 'Cucho llegó', 'Emilia abrió la puerta'], correct: 1, tip: 'Compara los minutos: 05, 15 y 20. El menor ocurrió antes.', explain: '09:05 va antes de 09:15 y 09:20. Una cronología ordena los hechos del más antiguo al más reciente.', figure: 'time' },
  { id: 'cipher', title: 'La carta secreta', skill: 'Criptografía', intro: 'En el código de 26 letras, A=1, B=2, C=3, D=4 y O=15. ¿Qué palabra forma 3 · 1 · 3 · 1 · 15?', opts: ['CACAO', 'CASA', 'COCO'], correct: 0, tip: 'Busca en el alfabeto la letra que ocupa cada posición; conserva el orden del mensaje. Ejemplo: 12 · 1 forma LA.', explain: '3=C, 1=A, 3=C, 1=A y 15=O. ¡CACAO! Has usado una clave de sustitución.', figure: 'cipher' },
  { id: 'map', title: 'El mapa de Cucho', skill: 'Orientación', intro: 'Estamos en A2. Las columnas A, B y C van de izquierda a derecha; las filas 1, 2 y 3 de arriba abajo. Si damos un paso al este, ¿dónde llegamos?', opts: ['A1', 'B2', 'A3'], correct: 1, tip: 'Este significa derecha. Cambia de columna, pero conserva la fila 2.', explain: 'B2. Las letras indican columnas y los números filas. Norte es arriba y este es derecha.', figure: 'map' },
  { id: 'proof', title: 'La prueba de la verdad', skill: 'Pensamiento crítico', intro: 'Alguien dice que una ventana se rompió a las 12:00. ¿Qué permite comprobar mejor la hora?', opts: ['Un rumor', 'Una foto fechada del momento', 'Que alguien parezca nervioso'], correct: 1, tip: 'Busca algo que se pueda revisar y contrastar, no una impresión.', explain: 'Una foto fechada aporta evidencia verificable. Aun así, debemos comprobar su autenticidad y compararla con otras fuentes.', figure: 'proof' },
];

const lessonsM02 = [
  { id: 'm02-fresh', title: '¿Nuevo o antiguo?', skill: 'Observación', intro: 'En la cocina del parque hay tres cosas sobre la mesa. ¿Cuál indica que alguien estuvo aquí hace muy poco?', opts: ['Un calendario del año pasado', 'Una manzana mordida que todavía no se pone café', 'Una maceta cubierta de polvo'], correct: 1, tip: 'Busca algo que cambia rápido con el tiempo: lo que se enfría, se seca o se oscurece en pocos minutos.', explain: '¡Bien visto! Una manzana mordida se oscurece en minutos. El polvo y un calendario viejo hablan de hace mucho tiempo.' },
  { id: 'm02-filter', title: 'Separar el ruido', skill: 'Pensamiento crítico', intro: 'Queremos saber quién movió el telescopio del club anoche. ¿Qué pista sirve para esa pregunta?', opts: ['Un póster de planetas colgado hace diez años', 'Marcas frescas de las patas del trípode en la alfombra', 'Una caja de galletas en la repisa'], correct: 1, tip: 'Pregúntate: ¿esta cosa cambió anoche o siempre estuvo así? Una pista se relaciona con la pregunta que investigamos.', explain: 'Exacto. Las marcas frescas cuentan lo que pasó anoche. Lo demás es interesante, pero no responde la pregunta.' },
  { id: 'm02-intuition', title: 'Tu nuevo poder: la Intuición', skill: 'Intuición', intro: 'En el salón, el botón «Intuición» hace que Cucho olfatee: un objeto que cambió hace poco brilla con un pulso dorado. Después, Cucho necesita unos segundos de descanso antes de volver a usarla. ¿Cuándo conviene usarla?', opts: ['Al entrar, antes de mirar nada, para que Cucho resuelva todo', 'Cuando ya revisé la escena y estoy atascada', 'Nunca: usarla resta puntos'], correct: 1, tip: 'La Intuición es una ayuda, no un atajo. Primero mira con tus propios ojos.', explain: '¡Exacto! Primero observas tú; si te atascas, Cucho te ayuda. Usarla no resta puntos, y las cargas extra se ganan en los Desafíos rápidos.' },
  { id: 'm02-order', title: 'Ordenar con pistas', skill: 'Lógica', intro: 'Un candado usa las cifras 2, 5 y 8. Las pistas dicen: «El 8 abre el camino» y «El 2 cierra la puerta». ¿Cuál es el orden?', opts: ['8 · 5 · 2', '2 · 5 · 8', '8 · 2 · 5'], correct: 0, tip: '«Abre» es el primer lugar y «cierra» el último. ¿Qué cifra queda para el medio?', explain: '8 · 5 · 2. Cuando las pistas fijan el primero y el último, el resto se deduce por descarte.' },
  { id: 'm02-wheel-old', hidden: true, title: 'La rueda que vuelve a empezar', skill: 'Lógica', intro: 'Una rueda de candado con números del 0 al 9 marca 7. Cada toque en la flecha hacia arriba suma 1. ¿Cuántos toques necesitas para llegar al 2?', opts: ['5 toques', '2 toques', '9 toques'], correct: 0, tip: 'Cuenta paso a paso: 7, 8, 9… y después del 9 la rueda vuelve al 0.', explain: '7 → 8 → 9 → 0 → 1 → 2: cinco toques. Las ruedas de un candado son circulares: después del 9 viene el 0.' },
  { id: 'm02-warm', title: 'Tibio, caliente o frío', skill: 'Cronología', intro: 'Un chocolate caliente se enfría del todo en unos 20 minutos. A las 16:30 encuentras una taza todavía tibia. ¿Cuándo es más probable que la hayan servido?', opts: ['A las 15:00', 'Cerca de las 16:20', 'Ayer en la tarde'], correct: 1, tip: 'Si se enfría en 20 minutos y aún está tibia, tuvo que servirse hace menos de 20 minutos.', explain: 'Cerca de las 16:20. Lo tibio nos da una ventana de tiempo: no la hora exacta, pero sí «hace poco».' },
  { id: 'm02-suspect', title: 'Sospecha no es prueba', skill: 'Pensamiento crítico', intro: 'En un salón hay huellas de barro. Un vecino tiene los zapatos embarrados. ¿Eso demuestra que él entró?', opts: ['Sí, el barro lo delata', 'No todavía: hay que comparar la forma de la huella con su zapato', 'Sí, si se pone nervioso cuando le preguntan'], correct: 1, tip: 'Mucha gente pisa barro un día de lluvia. ¿Qué podríamos comparar para estar seguros?', explain: 'Correcto. Los zapatos embarrados son una sospecha. Comparar la huella con la suela la convierte en evidencia (o la descarta).' },
];

const lessonsM03 = [
  { id: 'm03-clock', title: 'El minutero manda', skill: 'Hora analógica', intro: 'En un reloj de agujas, el minutero apunta al 6 y la aguja corta está entre el 3 y el 4. ¿Qué hora es?', opts: ['3:30', '6:15', '4:30'], correct: 0, tip: 'Cada número del minutero vale 5 minutos: 6 × 5 = 30. La aguja corta ya pasó el 3, pero no llega al 4.', explain: '¡Las 3:30! La aguja corta dice la hora (ya pasó el 3) y el minutero, los minutos (6 × 5 = 30).' },
  { id: 'm03-add', title: 'Sumar tiempo', skill: 'Cálculo de tiempo', intro: 'Una campana sonó a las 4:50. La siguiente suena 25 minutos después. ¿A qué hora suena?', opts: ['5:15', '4:75', '5:25'], correct: 0, tip: 'De 4:50 a 5:00 hay 10 minutos. ¿Cuántos faltan para completar 25?', explain: '4:50 + 10 minutos = 5:00, y 15 minutos más = 5:15. Una hora tiene 60 minutos: por eso no existe «4:75».' },
  { id: 'm03-pattern', title: 'Seguir el patrón', skill: 'Secuencias', intro: 'Una torre toca: grande, pequeña, grande, pequeña, grande… ¿Cuál sigue?', opts: ['Pequeña', 'Grande', 'Mediana'], correct: 0, tip: 'Mira cómo se repite: después de cada grande viene…', explain: 'Pequeña. El patrón alterna grande y pequeña. Encontrar lo que se repite ayuda a recordar secuencias largas.' },
  { id: 'm03-order', title: 'Contar no es ordenar', skill: 'Secuencias', intro: 'Ana tocó 3 campanas: roja, azul y verde. Luis solo anotó «3 campanas». ¿Puede repetir la canción con lo que anotó?', opts: ['Sí, sabe cuántas fueron', 'No: le falta saber en qué orden sonaron', 'Sí, si las toca muy rápido'], correct: 1, tip: 'Saber «cuántas» no es lo mismo que saber «cuál primero».', explain: 'Exacto. Contar dice cuántas; el orden dice cuál va primero. Para repetir una secuencia necesitas el orden.' },
  { id: 'm03-proof', title: 'De la sospecha a la prueba', skill: 'Pensamiento crítico', intro: 'Viste a alguien correr hacia un parque. Después encuentras su gorra junto al columpio roto. ¿Qué tienes ahora?', opts: ['Una prueba de que estuvo junto al columpio', 'La prueba de que rompió el columpio', 'Nada útil'], correct: 0, tip: 'Una prueba demuestra algo concreto… y nada más que eso.', explain: 'La gorra prueba que estuvo ahí. Para saber si rompió el columpio necesitamos más pruebas. ¡Cuidado con concluir de más!' },
];

// Academia por caso: encabezado, saludo de Cucho y lecciones.
export const academies = {
  m01: { sub: 'Cinco entrenamientos breves antes de la misión. Puedes volver cuando quieras.', say: '¡Emi! Antes de resolver misterios, practiquemos cómo observar, leer códigos y comprobar nuestras ideas.', lessons: lessonsM01 },
  // (las lecciones con hidden: true quedan fuera de la lista)
  m02: { sub: 'Las notas de Don Aurelio: seis prácticas para el Salón del Relojero, incluida tu nueva Intuición.', say: '¡Miau! Aquí todo es viejo y polvoriento… Practiquemos cómo reconocer lo que cambió hace poco.', lessons: lessonsM02.filter((l) => !l.hidden) },
  m03: { sub: 'Notas para la Torre del Reloj: horas, secuencias y pruebas.', say: '¡Miau! Las torres tienen campanas… y cuervos. Prepárate para escuchar con atención.', lessons: lessonsM03 },
};
export const academyFor = (id) => academies[id] || academies.m01;
export const allLessons = Object.values(academies).flatMap((a) => a.lessons);
export const lessons = lessonsM01; // compatibilidad

export const generalCoach = { title: 'Orientación de la misión', prompts: [
  ['¿Qué hago ahora?', 'Mira el «Siguiente paso» del expediente: la pestaña con el punto dorado es la que tiene una acción pendiente.'],
  ['¿Puedo equivocarme?', '¡Por supuesto! Una hipótesis se puede corregir. No perderás XP por pedir ayuda ni por probar una respuesta incorrecta.'],
  ['¿Dónde repaso lo aprendido?', 'La Academia tiene ejercicios cortos y la Biblioteca de conocimientos explica los conceptos. Puedes volver a ellas en cualquier momento.'],
] };

const studyCommon = [
  { title: 'Leer la hora y ordenar acontecimientos', text: 'En una cronología, los hechos se ordenan por el momento en que ocurrieron. Ejemplo: 08:10 ocurre antes que 08:45. Distingue la hora de un hecho de la hora en que alguien lo descubre.' },
  { title: 'Cifrado A1Z26', text: 'Este código asigna números a las letras del alfabeto de 26 letras, sin Ñ. Por ejemplo, 3 · 1 · 19 · 1 significa CASA.', alphabet: true },
  { title: 'Coordenadas en una cuadrícula', text: 'Primero identificamos la columna (letra), después la fila (número). Si el norte está arriba y el este a la derecha, desde A2 un paso al este lleva a B2; un paso al norte lleva a A1.' },
  { title: 'Hechos, hipótesis y evidencias', text: 'Un hecho es algo que podemos comprobar. Una hipótesis es una explicación provisional. Una evidencia es información que ayuda a comprobar o descartar esa explicación. Una contradicción es una razón para seguir investigando, no una prueba automática de culpabilidad.' },
];

// Biblioteca de conocimientos: temas comunes + los del caso actual.
const studyByMission = {
  m03: [
    { title: 'Leer un reloj de agujas', text: 'La aguja corta marca la hora y la larga, los minutos. Cada número del minutero vale 5 minutos: en el 3 son 15 minutos («y cuarto»), en el 6 son 30 («y media») y en el 9 son 45 («menos cuarto»).' },
    { title: 'Sumar y restar minutos', text: 'Una hora tiene 60 minutos. Para sumar, completa primero la hora en punto: 4:50 + 25 minutos = 4:50 + 10 (llegas a 5:00) + 15 = 5:15.' },
    { title: 'Secuencias y patrones', text: 'Una secuencia es una lista en orden. Si encuentras lo que se repite (el patrón), es más fácil recordarla y adivinar lo que sigue.' },
  ],
  m02: [
    { title: 'Pistas frescas y pistas antiguas', text: 'Algunas cosas cambian rápido: el té se enfría, el barro se seca, las marcas nuevas brillan. Otras cambian muy lento: el polvo se acumula durante meses y el papel se pone amarillo con los años. Comparar lo nuevo con lo viejo ayuda a saber qué pasó hace poco.' },
    { title: 'Ordenar con pistas', text: 'Cuando unas pistas fijan algunos lugares (el primero, el último), las demás cifras se ordenan por descarte: prueba, compara y descarta lo que no cumple.' },
    { title: 'Ruedas y candados', text: 'En una rueda de números del 0 al 9, después del 9 viene otra vez el 0. Para pasar de 7 a 2 subiendo la rueda: 8, 9, 0, 1, 2 (cinco pasos).' },
  ],
};
export const studyFor = (id) => [...studyCommon, ...(studyByMission[id] || [])];
// Todos los temas de la temporada: los comunes y luego los de cada caso (con su número).
export const studyAll = () => [...studyCommon, ...Object.entries(studyByMission).flatMap(([id, list]) => list.map((s) => ({ ...s, caseId: id })))];
export const study = studyCommon; // compatibilidad
