// Misión 02 · El misterio de la primera llave
// Salón del Relojero: inspección avanzada (5 pistas reales + 5 distractores), cerradura de
// engranajes con el código 3196 del Caso 01 y deducción final.
// PENDIENTE DE REVISIÓN: el desenlace y el Secreto 2 son una propuesta para cerrar el caso.

const REAL = ['mud', 'tea', 'lock', 'note', 'glove'];

const mission = {
  id: 'm02',
  version: 1,
  number: '02',
  season: 'Temporada 1',
  title: 'El misterio de la primera llave',
  pitch: 'La llave y el código 3196 abren el Salón del Relojero. Alguien estuvo ahí hace muy poco buscando el segundo secreto.',
  meta: '9 a 12 años · 15 a 25 minutos · sin cronómetro',
  maxXP: 190,
  completeOn: 'board',

  art: {
    hero: { src: './assets/scenes/salon.webp', w: 1376, h: 768, alt: 'El Salón del Relojero: un comedor antiguo con tazas de té sobre la mesa' },
    office: { src: './assets/scenes/oficina.webp', w: 1376, h: 768, alt: 'Emilia y Cucho miran un tablero de corcho lleno de fotos unidas con hilo rojo' },
  },

  // Las pistas reales se guardan en el cuaderno al confirmar la inspección.
  evidence: {
    mud:   { code: 'P01', title: 'Huellas de barro fresco', text: 'Huellas de zapato con barro todavía húmedo en el alféizar de la ventana.' },
    tea:   { code: 'P02', title: 'Taza de té tibia',        text: 'La taza aún está tibia y el té huele a recién hecho.' },
    lock:  { code: 'P03', title: 'Cajón forzado',           text: 'El cajón del aparador quedó abierto, con rayones nuevos y brillantes junto a la cerradura.' },
    note:  { code: 'P04', title: 'Nota rasgada con brújula', text: 'Entre los papeles revueltos del aparador, media hoja con una brújula dibujada y las palabras «…bajo los engranajes».' },
    glove: { code: 'P05', title: 'Guante moderno',          text: 'Un guante blanco de tela técnica, colgando del cajón, con etiqueta de este año. Nada en el salón es tan nuevo.' },
  },
  witnesses: {
    ines: { name: 'Inés', role: 'Restauradora · guarda las llaves del ala', tint: 'teal', face: 'ines', text: '«Nadie entra al ala clausurada desde hace veinte años: yo tengo las únicas llaves de la puerta. Aunque hoy, cerca de las cinco, oí un golpe en la ventana del salón… pensé que era el viento».' },
  },

  skills: { observacion: 'Observación', lectura: 'Escuchar testigos', logica: 'Lógica y variables', critico: 'Pensamiento crítico' },
  awards: { salon: [50, 'observacion'], ines: [10, 'lectura'], when: [20, 'lectura'], lock: [40, 'logica'], board: [70, 'critico'] },

  rules: {},
  tasks: [
    { label: 'Filtrar las 5 pistas reales del salón', done: (c) => !!c.m.solved.salon },
    { label: 'Entrevistar a Inés', done: (c) => !!c.m.solved.when },
    { label: 'Abrir el compartimento de engranajes', done: (c) => !!c.m.solved.lock },
    { label: 'Explicar qué ocurrió', done: (c) => !!c.m.solved.board },
  ],
  next(c) {
    const s = c.m.solved;
    if (!s.salon) return { scene: 'salon', text: 'Inspecciona el salón y guarda solo las 5 pistas que sirven.' };
    if (!c.spoke('ines')) return { scene: 'entrevista', text: 'Habla con Inés: ella guarda las llaves del ala.' };
    if (!s.when) return { scene: 'entrevista', text: 'Cruza lo que dijo Inés con las pistas del salón.' };
    if (!s.lock) return { scene: 'cerradura', text: 'Ordena las cifras 3, 1, 9 y 6 con los versos y abre el compartimento.' };
    if (!s.board) return { scene: 'conclusion', text: 'Conecta cuándo entró alguien, qué buscaba y qué lo demuestra.' };
    return null;
  },
  generalHint(c) {
    const s = c.m.solved;
    if (!s.salon) return 'Fíjate en lo que es nuevo o reciente. Un objeto viejo puede ser bonito, pero no cuenta lo que pasó hoy.';
    if (!s.when) return 'Inés oyó un golpe cerca de las cinco. ¿Qué pistas del salón también dicen «hace poco»?';
    if (!s.lock) return 'Las cifras son las del Caso 01 (3, 1, 9, 6), pero en otro orden. Lee los versos: ¿cuál abre y cuál cierra?';
    if (!s.board) return 'Une una pista que muestre que fue hace poco con otra que explique qué buscaban.';
    return '¡Caso resuelto! Revisa lo aprendido en Mi progreso.';
  },

  briefing: [
    { type: 'say', who: 'emi', mood: 'determinada', text: 'Con la llave del cuaderno y el código 3196 abrimos el Salón del Relojero. Pero alguien llegó antes que nosotros.' },
    { type: 'say', who: 'cucho', mood: 'curioso', text: '¡Miau! Huele a té… y a barro. ¡Y hay muchísimas cosas viejas para olfatear!' },
    { type: 'note', title: 'Objetivo de la misión', text: 'Distinguir las pistas reales de los objetos que solo decoran, abrir el compartimento oculto y explicar qué ocurrió con evidencias.' },
  ],

  scenes: [
    {
      id: 'salon', tab: 'Salón', icon: 'magnifying-glass',
      title: 'El Salón del Relojero', sub: 'Diez objetos llaman la atención. Solo cinco cuentan lo que pasó hace poco.',
      blocks: [
        { type: 'say', who: 'emi', mood: 'curiosa', text: 'Tenemos espacio para 5 pruebas. Toca los objetos de la escena, lee su ficha y decide: ¿la guardamos o la descartamos?' },
        { type: 'puzzle', kind: 'inspection', id: 'salon' },
        { type: 'actions', items: [{ label: 'Hablar con Inés', go: 'entrevista', primary: true, when: (c) => c.m.solved.salon }, { label: 'Abrir el cuaderno', open: 'notebook' }] },
      ],
    },
    {
      id: 'entrevista', tab: 'Inés', icon: 'chat-circle-dots',
      title: 'La guardiana de las llaves', sub: 'Un testimonio vale más cuando coincide con las pruebas.',
      blocks: [
        { type: 'locked', when: (c) => !c.m.solved.salon, text: 'Antes de preguntar, reúne las pistas del salón.', go: 'salon', label: 'Volver al salón' },
        { type: 'say', who: 'emi', mood: 'curiosa', when: (c) => c.m.solved.salon, text: 'Inés cuida el ala clausurada. Preguntémosle si vio o escuchó algo hoy.' },
        { type: 'witnesses', when: (c) => c.m.solved.salon },
        { type: 'puzzle', kind: 'choice', id: 'when', title: 'Cruzar el testimonio con las pruebas', skill: 'Escuchar testigos', when: (c) => c.spoke('ines'), requires: () => true },
        { type: 'actions', when: (c) => c.m.solved.when, items: [{ label: 'Ir a la cerradura', go: 'cerradura', primary: true }] },
      ],
    },
    {
      id: 'cerradura', tab: 'Cerradura', icon: 'lock-simple',
      title: 'Bajo los engranajes', sub: 'La nota rasgada habla de algo escondido bajo los engranajes del reloj.',
      blocks: [
        { type: 'locked', when: (c) => !c.m.solved.when, text: 'Primero habla con Inés y cruza su testimonio con las pistas.', go: 'entrevista', label: 'Ir con Inés' },
        { type: 'say', who: 'emi', mood: 'determinada', when: (c) => c.m.solved.when, text: 'Detrás del péndulo hay una cerradura de cuatro engranajes. Tiene rayones viejos y otros nuevos y brillantes: dos personas intentaron forzarla… y ninguna la abrió.' },
        { type: 'say', who: 'cucho', mood: 'curioso', when: (c) => c.m.solved.when && !c.m.solved.lock, text: '¡Miau! Las pistas que guardamos tienen algo escrito al reverso. ¿Serán versos?' },
        { type: 'puzzle', kind: 'lock', id: 'lock', title: 'La cerradura de engranajes', skill: 'Probar variables y descartar', when: (c) => c.m.solved.when, requires: (c) => c.m.solved.when },
        { type: 'actions', when: (c) => c.m.solved.lock, items: [{ label: 'Explicar qué ocurrió', go: 'conclusion', primary: true }] },
      ],
    },
    {
      id: 'conclusion', tab: 'Deducción', icon: 'scales',
      art: 'office', caption: 'El tablero de Emilia',
      title: '¿Qué pasó en el salón?', sub: 'Una explicación vale cuando las pruebas la respaldan.',
      blocks: [
        { type: 'locked', when: (c) => !c.m.solved.lock, text: 'Abre el compartimento antes de sacar conclusiones.', go: 'cerradura', label: 'Ir a la cerradura' },
        { type: 'puzzle', kind: 'board', id: 'board', title: 'Tablero de deducción', skill: 'Pensamiento crítico', when: (c) => c.m.solved.lock && !c.m.solved.board, requires: () => true },
        { type: 'ending', when: (c) => c.m.solved.board },
        { type: 'actions', when: (c) => c.m.solved.board, items: [{ label: 'Ver mi progreso', go: 'progreso', primary: true }, { label: 'Volver a la Guarida', go: 'inicio' }] },
      ],
    },
  ],

  ending: {
    title: '¡El segundo secreto está a salvo!',
    paragraphs: [
      'Alguien entró al salón hace muy poco: el barro aún estaba húmedo y el té, tibio. Entró por la ventana, forzó el cajón del aparador y se fue con prisa, dejando un guante.',
      'La nota rasgada buscaba una brújula «bajo los engranajes». Gracias a la llave y al código del Caso 01, Emilia y Cucho la encontraron primero.',
      'Pero a la nota le falta su otra mitad. ¿La tendrá quien entró antes que nosotros?',
    ],
    secret: { title: 'Secreto 2 descubierto', text: 'Una brújula de bronce cuya aguja no apunta al norte, sino a la Torre del Reloj. Dentro de la tapa hay una nota doblada: «Cuando la torre cante, escucha el orden». Grabado en la tapa:', code: 'II', img: './assets/items/brujula.webp', alt: 'Brújula de bronce abierta, con una nota doblada en la tapa', question: '¿Quién más la está buscando?' },
    say: { who: 'emi', mood: 'feliz', text: 'No adivinamos: separamos lo nuevo de lo viejo y dejamos que las pruebas hablaran.' },
    call: {
      art: './assets/scenes/videollamada.webp', caption: 'Videollamada con papá', alt: 'Emilia conversa por videollamada con su papá, que está en una carpa de expedición',
      lines: [
        { who: 'emi', mood: 'feliz', text: '¡Papá, mira! Una brújula de bronce. Su aguja no apunta al norte: apunta a la Torre del Reloj. Y la cerradura no abría con 3196, sino con 6193.' },
        { who: 'cristian', mood: 'curioso', text: '¿Cómo descubriste el orden?' },
        { who: 'emi', mood: 'determinada', text: 'Con los versos: uno decía qué cifra abre, otro cuál cierra, y el resto lo descartamos probando. ¡Un verso ni siquiera tenía cifras!' },
        { who: 'cristian', mood: 'preocupado', text: 'Esa brújula… ten mucho cuidado, Emi. No eres la única que la busca.' },
      ],
    },
  },

  puzzles: {
    salon: {
      art: './assets/scenes/salon.webp', w: 1376, h: 768, label: 'Salón del Relojero',
      intuitionDurationMs: 3000, intuitionCooldownMs: 14000, requiredSlots: 5, cuchoEveryMs: 45000,
      items: [
        { id: 'mud', x: 83.0, y: 55.4, relevant: true, cut: { src: './assets/scenes/salon-cuts/mud.webp', x: 77.6, y: 48.4, w: 10.8 },  title: 'Huellas de barro fresco', desc: 'Huellas de zapato en el alféizar de la ventana. El barro todavía está húmedo y brilla.' },
        { id: 'tea', x: 41.7, y: 51.4, relevant: true, cut: { src: './assets/scenes/salon-cuts/tea.webp', x: 39.4, y: 48.5, w: 4.6 },  title: 'Taza de té tibia',        desc: 'Todavía está tibia y el té huele a recién hecho. Alguien la dejó aquí hace muy poco.' },
        { id: 'lock', x: 14.0, y: 53.5, relevant: true, cut: { src: './assets/scenes/salon-cuts/lock.webp', x: 10.2, y: 48.6, w: 7.6 },  title: 'Cajón forzado',           desc: 'El cajón del aparador quedó abierto. Junto a la cerradura hay rayones nuevos y brillantes.' },
        { id: 'note', x: 9.4, y: 47.0, relevant: true, cut: { src: './assets/scenes/salon-cuts/note.webp', x: 5.1, y: 43, w: 8.7 },  title: 'Nota rasgada con brújula', desc: 'Entre los papeles revueltos hay media hoja con una brújula dibujada y las palabras «…bajo los engranajes».' },
        { id: 'glove', x: 18.5, y: 53.1, relevant: true, cut: { src: './assets/scenes/salon-cuts/glove.webp', x: 16.7, y: 47.9, w: 3.6 },  title: 'Guante moderno',          desc: 'Un guante blanco de tela técnica, con etiqueta de este año, colgando del cajón. No combina con nada del salón.' },
        { id: 'clock', x: 42.3, y: 85.3, relevant: false, cut: { src: './assets/scenes/salon-cuts/clock.webp', x: 38.1, y: 78.6, w: 8.4 }, title: 'Reloj de mesa en el suelo', desc: 'Un reloj de mesa antiguo. Tiene polvo dentro de la esfera: no funciona hace años y lo usan para trabar la mesa coja.' },
        { id: 'paper', x: 67.2, y: 81.5, relevant: false, cut: { src: './assets/scenes/salon-cuts/paper.webp', x: 63.6, y: 77, w: 7.3 }, title: 'Periódicos de 1985',      desc: 'Amarillentos y quebradizos. Las noticias tienen casi cuarenta años.' },
        { id: 'candle', x: 40.9, y: 23.3, relevant: false, cut: { src: './assets/scenes/salon-cuts/candle.webp', x: 38.8, y: 17.5, w: 4.2 }, title: 'Candelabro decorativo',   desc: 'Las velas nunca se encendieron: la mecha sigue blanca y cubierta de polvo.' },
        { id: 'recipe', x: 63.0, y: 35.1, relevant: false, cut: { src: './assets/scenes/salon-cuts/recipe.webp', x: 60.8, y: 31.5, w: 4.4 }, title: 'Libro de recetas',        desc: 'Recetas de pasteles de la abuela del relojero. Huele a canela, no a misterio.' },
        { id: 'oldkey', x: 6.5, y: 11.3, relevant: false, cut: { src: './assets/scenes/salon-cuts/oldkey.webp', x: 1, y: 0, w: 11 }, title: 'Cuadro del bosque',       desc: 'Un óleo de un bosque, con el marco cubierto de polvo. Lleva colgado ahí desde siempre.' },
      ],
      cuchoGags: [
        { title: '¡Mira, mira!', text: 'Un ratoncito… ¡de juguete!', emiReply: 'Jaja, Cucho, buen instinto de cazador, pero el ratón no se llevó nada. ¡Concéntrate!', img: './assets/cast/cucho-raton.webp', alt: 'Cucho levanta orgulloso un ratoncito de juguete' },
        { title: '¡Hallazgo sospechoso!', text: 'Una galleta de atún junto a mi plato.', emiReply: '¡Cucho! Eso es tu comida. ¡Concéntrate en las pistas!' },
        { title: '¡Prueba peluda!', text: 'Una pelusa enorme detrás de la chimenea.', emiReply: '¡Es tu propio pelo, Cucho! Lo dejaste al entrar.' },
        { title: '¡Tesoro!', text: 'Una espina de pescado brillante.', emiReply: 'Eso es comida, no evidencia. ¡Sigamos buscando!' },
      ],
      cuchoHelp: '¡Miau! Por aquí huele a algo reciente. ¡Mira dónde brilla mi huella!',
      wrong: [
        'Tenemos 5 objetos, pero alguno no tiene relación con lo que ocurrió hace poco. Revisemos las descripciones.',
        'Pregúntate por cada objeto: ¿esto muestra algo que pasó hoy, o lleva años aquí?',
        'Lo antiguo y polvoriento no nos dice qué pasó hoy. Busca lo húmedo, lo tibio y lo nuevo.',
      ],
      ok: 'Las 5 pruebas muestran algo reciente: barro húmedo, té tibio, rayones nuevos, una nota y un guante moderno.',
    },

    // Las cifras del Caso 01 (3196) en el orden «del corazón» de Don Aurelio: 6-1-9-3.
    lock: {
      answer: '6193', set: ['3', '1', '9', '6'], setLabel: 'Cifras del código del Caso 01',
      guide: 'Las ruedas solo tienen las cifras 3, 1, 9 y 6. Gíralas con las flechas, lee los versos y prueba: cada rueda que quede en su lugar se pondrá verde y quedará fija.',
      riddle: 'Del cuaderno de Don Aurelio: «Mi llave abre con 3196, pero en el orden de mi corazón».',
      versesTitle: 'Al reverso de cada pista hay un verso',
      verses: [
        { ev: 'note', text: 'El seis abre el camino.' },
        { ev: 'glove', text: 'El tres cierra la puerta.' },
        { ev: 'tea', text: 'La menor va justo antes que la mayor.' },
        { ev: 'lock', text: 'La mayor nunca toca los extremos.' },
        { ev: 'mud', text: 'Quien empuja con prisa, solo raya el bronce.' },
      ],
      ok: '¡Clic! 6 · 1 · 9 · 3: el orden del corazón de Don Aurelio. El compartimento bajo los engranajes se abre.',
      retry: 'Relee los versos: ¿qué cifra abre? ¿Cuál cierra? Las del medio se ordenan con el verso de la menor y la mayor.',
      hints: ['«Abre el camino» es la primera rueda y «cierra la puerta» es la última.', 'Si el 6 va primero y el 3 al final, en el medio quedan el 1 y el 9.', '«La menor va justo antes que la mayor»: el 1 va antes que el 9. Y un verso no aporta ninguna cifra: no todo dato sirve.'],
    },

    when: {
      question: 'Inés oyó un golpe en la ventana cerca de las cinco. El té sigue tibio y el barro del alféizar está húmedo. Además, ella tiene las únicas llaves de la puerta. ¿Qué podemos concluir?',
      options: ['Alguien entró por la ventana hace poco, cerca de las cinco', 'Inés entró al salón con sus llaves', 'Fue el viento: nadie entró al salón'],
      correct: 0,
      ok: 'Tres datos independientes dicen lo mismo: el golpe, el té tibio y el barro húmedo. Y como la puerta estaba cerrada con llave, quien entró usó la ventana.',
      retry: 'Compara el testimonio con las pruebas. ¿Qué dicen el té tibio y el barro húmedo sobre la hora? ¿Por dónde se puede entrar sin llaves?',
      hints: ['Busca qué pistas dicen «hace poco».', 'Si la puerta tiene llave y solo Inés las tiene, ¿por dónde entró alguien más?'],
    },

    board: {
      labels: { who: '¿Cuándo entró alguien?', why: '¿Qué buscaba?', proof: '¿Qué lo demuestra?' },
      plain: true,
      suspects: [{ id: 'recent', name: 'Hace muy poco', role: 'Hoy mismo' }, { id: 'old', name: 'Hace muchos años', role: 'Cuando cerró el salón' }, { id: 'never', name: 'Nadie entró', role: 'Todo es del relojero' }],
      motives: [{ id: 'compass', text: 'La brújula escondida bajo los engranajes' }, { id: 'recipes', text: 'El libro de recetas' }, { id: 'clock', text: 'Arreglar el reloj de pie' }],
      maxProofs: 2,
      sentence: ['Alguien entró', 'para buscar'],
      guide: 'Elige cuándo entró alguien, qué buscaba y dos pruebas: una que muestre que fue hace poco y otra que explique qué buscaba.',
      check(sel) {
        if (sel.who !== 'recent') return { ok: false, msg: 'Revisa las pruebas: ¿el barro y el té parecen de hace años o de hoy?' };
        if (sel.why !== 'compass') return { ok: false, msg: 'Cuándo está bien. ¿Qué prueba habla de algo escondido «bajo los engranajes»?' };
        if (!sel.proof.includes('note') || !sel.proof.some((p) => ['mud', 'tea', 'glove', 'lock'].includes(p))) return { ok: false, msg: 'Elige una prueba de que fue reciente y la nota que explica qué buscaban.' };
        return { ok: true, msg: 'Deducción respaldada por evidencias.' };
      },
      hints: ['Lo húmedo y lo tibio no duran años.', 'La nota rasgada menciona lo que buscaban.', 'Combina la nota con una prueba reciente: barro, té, guante o rayones.'],
    },
  },

  // Al confirmar la inspección, las pistas reales pasan al cuaderno.
  onSolve(id, c) {
    if (id === 'salon') REAL.forEach((e) => { if (!c.m.evidence.includes(e)) c.m.evidence.push(e); });
  },
};

export default mission;
