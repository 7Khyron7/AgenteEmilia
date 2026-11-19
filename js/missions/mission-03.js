// Misión 03 · El misterio de la Torre del Reloj
// La brújula apunta a la torre. Julián (presentado en el duelo del radar) llegó antes y trabó el mecanismo.
// Etapas: inspección con Intuición (5 de 10 objetos) → reloj y campanas → deducción (de la sospecha a la prueba).

const REAL = ['tweed', 'watch', 'oil', 'tally', 'steps'];
const CUT = (id) => `./assets/scenes/torre-cuts/${id}.webp`;

const mission = {
  id: 'm03',
  version: 1,
  number: '03',
  season: 'Temporada 1',
  title: 'El misterio de la Torre del Reloj',
  pitch: 'La aguja de la brújula apunta a la Torre del Reloj. Alguien llegó antes y trabó su mecanismo.',
  meta: '9 a 12 años · 20 a 30 minutos · sin cronómetro',
  maxXP: 170,
  completeOn: 'board',

  art: {
    hero: { src: './assets/scenes/torre.webp', w: 1376, h: 768, alt: 'La sala de máquinas de la Torre del Reloj, con la gran esfera de cristal iluminada por el atardecer' },
  },

  evidence: {
    tweed: { code: 'T01', title: 'Hebra de tela tweed', text: 'Un hilo de tela café en espiga, enganchado en los dientes del engranaje trabado. Alguien empujó la máquina con la ropa muy cerca.' },
    watch: { code: 'T02', title: 'Reloj de bolsillo caído', text: 'Un reloj de bolsillo con la tapa abierta y la cadena cortada. No tiene polvo: se cayó hace muy poco.' },
    oil:   { code: 'T03', title: 'Aceitera recién usada', text: 'Una gota de aceite fresco brilla en la punta. Alguien intentó aflojar los engranajes a la fuerza.' },
    tally: { code: 'T04', title: 'Marcas de tiza', text: 'Rayas de tiza nuevas en la viga: ocho marcas. Alguien contó campanadas… pero no anotó el orden.' },
    steps: { code: 'T05', title: 'Huellas de zapatillas', text: 'Huellas de barro todavía húmedo, de zapatillas modernas, que van de la máquina hacia la puerta.' },
    glove2: { code: 'P05', title: 'Guante moderno (Caso 02)', text: 'El guante que dejó el intruso del Salón del Relojero: tela técnica, con etiqueta de este año.' },
  },
  witnesses: {},

  skills: { observacion: 'Observación', tiempo: 'Hora y secuencias', critico: 'Pensamiento crítico' },
  awards: { sala: [50, 'observacion'], bells: [50, 'tiempo'], board: [70, 'critico'] },

  rules: {},
  tasks: [
    { label: 'Encontrar las 5 pistas recientes de la torre', done: (c) => !!c.m.solved.sala },
    { label: 'Hacer cantar la torre', done: (c) => !!c.m.solved.bells },
    { label: 'Demostrar quién trabó el engranaje', done: (c) => !!c.m.solved.board },
  ],
  next(c) {
    const s = c.m.solved;
    if (!s.sala) return { scene: 'sala', text: 'Inspecciona la sala de máquinas y guarda las 5 pistas recientes.' };
    if (!s.bells) return { scene: 'campanas', text: 'Pon el reloj en la hora del acertijo y repite el canto de la torre.' };
    if (!s.board) return { scene: 'conclusion', text: 'Demuestra con pruebas quién trabó el engranaje.' };
    return null;
  },
  generalHint(c) {
    const s = c.m.solved;
    if (!s.sala) return 'Busca lo que cambió hoy: lo que brilla, lo húmedo, lo que no tiene polvo.';
    if (!s.bells) return '«Un cuarto de hora» son 15 minutos: el minutero apunta al 3. Y en las campanas, fíjate en el orden de los colores.';
    if (!s.board) return 'Una sospecha (llegar primero) no basta. ¿Qué pruebas unen a alguien con la máquina?';
    return '¡Caso resuelto! Revisa lo aprendido en Mi progreso.';
  },

  // Lo que trae el Sobre 03
  briefing: [
    { type: 'say', who: 'emi', mood: 'determinada', text: 'La aguja de la brújula no deja de apuntar a la Torre del Reloj. Y Julián dijo que nos veríamos ahí…' },
    { type: 'note', letter: true, icon: 'book-open-text', title: 'La nota de la tapa de la brújula', text: '«Cuando la torre cante, escucha el orden».' },
    { type: 'say', who: 'cucho', mood: 'curioso', text: '¡Miau! Las torres tienen campanas… y cuervos. Los cuervos me ponen las orejas de punta.' },
    { type: 'note', title: 'Objetivo de la misión', text: 'Encontrar las pistas recientes en la sala de máquinas, hacer cantar la torre y demostrar quién trabó el engranaje: con pruebas, no solo con sospechas.' },
  ],

  scenes: [
    {
      id: 'sala', tab: 'Sala de máquinas', icon: 'magnifying-glass',
      title: 'La sala de máquinas', sub: 'Diez objetos en la torre. Solo cinco cuentan lo que pasó hoy.',
      blocks: [
        { type: 'say', who: 'emi', mood: 'curiosa', text: 'Un engranaje está trabado. Busquemos lo que cambió hace poco: guardaremos 5 pruebas y descartaremos lo que lleva años aquí.' },
        { type: 'puzzle', kind: 'inspection', id: 'sala' },
        { type: 'actions', items: [{ label: 'Ir a las campanas', go: 'campanas', primary: true, when: (c) => c.m.solved.sala }, { label: 'Abrir el cuaderno', open: 'notebook' }] },
      ],
    },
    {
      id: 'campanas', tab: 'Campanas', icon: 'puzzle-piece',
      title: 'Cuando la torre cante', sub: 'Primero la hora correcta. Después, escuchar el orden.',
      blocks: [
        { type: 'locked', when: (c) => !c.m.solved.sala, text: 'Primero revisa la sala de máquinas.', go: 'sala', label: 'Ir a la sala' },
        { type: 'say', who: 'emi', mood: 'curiosa', when: (c) => c.m.solved.sala, text: 'Las marcas de tiza dicen que alguien contó ocho campanadas. Pero la nota no dice «cuenta»: dice «escucha el orden».' },
        { type: 'puzzle', kind: 'bells', id: 'bells', title: 'El reloj y las campanas', skill: 'Leer la hora, sumar tiempo y recordar secuencias', when: (c) => c.m.solved.sala, requires: (c) => c.m.solved.sala },
        { type: 'actions', when: (c) => c.m.solved.bells, items: [{ label: 'Explicar qué pasó', go: 'conclusion', primary: true }] },
      ],
    },
    {
      id: 'conclusion', tab: 'Deducción', icon: 'scales',
      title: '¿Quién trabó el engranaje?', sub: 'De la sospecha a la prueba.',
      blocks: [
        { type: 'locked', when: (c) => !c.m.solved.bells, text: 'Haz cantar la torre antes de sacar conclusiones.', go: 'campanas', label: 'Ir a las campanas' },
        { type: 'say', who: 'emi', mood: 'determinada', when: (c) => c.m.solved.bells && !c.m.solved.board, text: 'En el radar solo vimos a Julián llegar primero: eso era una sospecha. Ahora busquemos qué pruebas lo unen a esta máquina… o qué pruebas lo descartan.' },
        { type: 'puzzle', kind: 'board', id: 'board', title: 'Tablero de deducción', skill: 'Pensamiento crítico', when: (c) => c.m.solved.bells && !c.m.solved.board, requires: () => true },
        { type: 'ending', when: (c) => c.m.solved.board },
        { type: 'actions', when: (c) => c.m.solved.board, items: [{ label: 'Ver mi progreso', go: 'progreso', primary: true }, { label: 'Volver a la Guarida', go: 'inicio' }] },
      ],
    },
  ],

  ending: {
    title: '¡El tercer secreto está a salvo!',
    paragraphs: [
      'Julián Vargas llegó antes y quiso mover las manecillas a la fuerza: trabó un engranaje, se le enganchó el chaleco y se le cayó el reloj de bolsillo. Contó las campanadas con tiza, pero nunca escuchó su orden.',
      'La torre no se abre a la fuerza: se abre a la hora correcta y escuchando. Detrás de la esfera, una compuerta guardaba el tercer secreto.',
    ],
    comic: {
      title: 'Esa tarde, en lo alto de la torre…',
      lines: [
        { who: 'julian', mood: 'apurado', text: '¡Esa torre debía abrirse a la fuerza! Mi papá dice que esto nos pertenece.' },
        { who: 'emi', mood: 'determinada', text: 'O a la hora correcta.' },
        { who: 'julian', mood: 'sorprendido', text: '¿Cómo supiste el orden de las campanas?' },
        { who: 'emi', mood: 'curiosa', text: 'Escuchando. Oye… la letra de esa media nota que tienes en la mano se parece mucho a la de la mía.' },
        { who: 'julian', mood: 'avergonzado', text: '¿Tu… mitad? Eh… ¡tengo que irme!' },
      ],
    },
    secret: { title: 'Secreto 3 descubierto', text: 'Un lente óptico de cristal ámbar que encaja en la tapa de la brújula. Al mirar por él desde lo alto de la torre, el techo de cristal del Invernadero brilla con un símbolo. Grabado en el aro:', code: 'III', img: './assets/items/lente-ambar.webp', alt: 'Un lente redondo de cristal ámbar con aro de bronce', question: '¿Qué mensaje se ve a través del lente?' },
    say: { who: 'emi', mood: 'feliz', text: 'Una sospecha nos dijo dónde mirar; las pruebas nos dijeron qué pasó.' },
    call: {
      art: './assets/scenes/videollamada.webp', caption: 'Videollamada con papá', alt: 'Emilia conversa por videollamada con su papá, que está en una carpa de expedición',
      lines: [
        { who: 'emi', mood: 'feliz', text: '¡Papá! Encontramos el tercer secreto… y conocí a un chico, Julián Vargas. Él también busca los secretos.' },
        { who: 'cristian', mood: 'preocupado', text: '¿Vargas? …¿Y cómo supiste que fue él quien trabó la torre?' },
        { who: 'emi', mood: 'determinada', text: 'Por la hebra de su chaleco en el engranaje y el reloj que se le cayó. En el radar solo era una sospecha.' },
        { who: 'cristian', mood: 'orgulloso', text: 'Eso es investigar, Emi. Cuando vuelva hay una historia que tengo que contarte.' },
      ],
    },
  },

  puzzles: {
    sala: {
      art: './assets/scenes/torre.webp', w: 1376, h: 768, label: 'Sala de máquinas de la Torre del Reloj',
      intuitionDurationMs: 3000, intuitionCooldownMs: 14000, requiredSlots: 5, cuchoEveryMs: 45000,
      items: [
        { id: 'tweed', x: 48.0, y: 58.3, relevant: true, cut: { src: CUT('tweed'), x: 45.8, y: 50.5, w: 4.5 }, title: 'Hebra de tela tweed', desc: 'Un hilo de tela café en espiga, enganchado en los dientes del engranaje trabado. Es tela de ropa, no de la máquina.' },
        { id: 'watch', x: 53.3, y: 95.6, relevant: true, cut: { src: CUT('watch'), x: 50.1, y: 92.8, w: 6.4 }, title: 'Reloj de bolsillo caído', desc: 'Tapa abierta y cadena cortada. No tiene ni una mota de polvo: se cayó hace muy poco.' },
        { id: 'oil', x: 67.1, y: 87.3, relevant: true, cut: { src: CUT('oil'), x: 62.5, y: 81.9, w: 9.2 }, title: 'Aceitera recién usada', desc: 'Una gota de aceite fresco brilla en la punta. Alguien intentó aflojar los engranajes.' },
        { id: 'tally', x: 83.9, y: 63.3, relevant: true, cut: { src: CUT('tally'), x: 78.5, y: 57.8, w: 10.9 }, title: 'Marcas de tiza', desc: 'Ocho rayas de tiza nuevas en la viga. Alguien contó campanadas… pero no anotó cuáles.' },
        { id: 'steps', x: 36.1, y: 90.6, relevant: true, cut: { src: CUT('steps'), x: 22.3, y: 84.9, w: 27.5 }, title: 'Huellas de zapatillas', desc: 'Barro todavía húmedo, con el dibujo de una zapatilla moderna. Van de la máquina hacia la puerta.' },
        { id: 'rope', x: 8.5, y: 91.3, relevant: false, cut: { src: CUT('rope'), x: 3.8, y: 84.6, w: 9.4 }, title: 'Cuerda polvorienta', desc: 'Una cuerda gruesa enrollada, con una capa de polvo encima. Nadie la ha movido en años.' },
        { id: 'toolbox', x: 81.2, y: 88.7, relevant: false, cut: { src: CUT('toolbox'), x: 75.6, y: 80.1, w: 11.2 }, title: 'Caja de herramientas antigua', desc: 'Las herramientas del viejo relojero, oxidadas y cada una en su lugar.' },
        { id: 'nest', x: 8.0, y: 8.7, relevant: false, cut: { src: CUT('nest'), x: 3.6, y: 2.6, w: 8.7 }, title: 'Nido en la repisa', desc: 'Un nido de cuervo lleno de botones y tapitas brillantes. Al cuervo le encanta lo que brilla… pero no tocó el engranaje.' },
        { id: 'papers', x: 92.6, y: 85.2, relevant: false, cut: { src: CUT('papers'), x: 88.8, y: 80.5, w: 7.6 }, title: 'Periódicos viejos', desc: 'Una pila amarillenta atada con cordel. Las noticias son de hace treinta años.' },
        { id: 'bell', x: 32.3, y: 28.6, relevant: false, cut: { src: CUT('bell'), x: 28.9, y: 21.9, w: 6.7 }, title: 'Campana colgante', desc: 'Una campana pequeña de bronce, quieta y polvorienta. Hoy nadie la ha tocado.' },
      ],
      cuchoGags: [
        { title: '¡Alerta!', text: 'Una pluma negra… ¡el cuervo anda cerca!', emiReply: 'Tranquilo, Cucho. El cuervo vive aquí: su pluma no es una pista de hoy.' },
        { title: '¡Dong!', text: 'Me metí debajo de la campana y ahora me zumban los bigotes.', emiReply: '¡Sal de ahí! Las campanas las vamos a escuchar después, en orden.' },
        { title: '¡Hallazgo brillante!', text: 'Una tapita dorada. ¿La guardo en mi colección?', emiReply: 'Esa es del nido del cuervo, Cucho. ¡Devuélvela, que es su tesoro!' },
      ],
      cuchoHelp: '¡Miau! Algo aquí huele a hoy. ¡Mira dónde brilla mi huella!',
      wrong: [
        'Tenemos 5 objetos, pero alguno lleva años en la torre. Revisemos las descripciones.',
        'Pregúntate: ¿tiene polvo? ¿está húmedo? ¿se movió hoy?',
        'Lo polvoriento y oxidado no cuenta lo que pasó hoy. Busca lo fresco, lo caído y lo recién marcado.',
      ],
      ok: 'Las 5 pruebas son de hoy: la hebra enganchada, el reloj caído, el aceite fresco, la tiza nueva y las huellas húmedas.',
    },

    bells: {
      riddle: 'Grabado en la placa del mecanismo: «Pon mis agujas un cuarto de hora después de las cinco. Entonces cantaré… escucha el orden».',
      target: { h: 5, m: 15 },
      bells: [{ name: 'Grande', color: '#c99a45' }, { name: 'Mediana', color: '#3c8fae' }, { name: 'Pequeña', color: '#3cae8f' }, { name: 'Campanita', color: '#c9533b' }],
      rounds: [[0, 2, 1], [0, 2, 1, 3], [0, 2, 1, 3, 2]],
      texts: {
        setTime: 'Fijar la hora',
        timeOk: '¡Clonc! Las agujas encajan en las 5:15 y la torre despierta.',
        wrongMin: 'La aguja de las horas está bien. ¿Dónde apunta el minutero cuando son «y cuarto»?',
        wrongHour: 'El minutero está bien. Ahora la aguja corta: ¿qué hora dice el acertijo?',
        wrongBoth: 'Lee el acertijo otra vez: primero las cinco, y después un cuarto de hora más (15 minutos).',
        listenTitle: 'Escucha el orden',
        listenFirst: 'Primero escuchemos a la torre: toca «Escuchar la torre».',
        wrongBell: '¡Ups! Esa no era. No pasa nada: escuchemos la secuencia otra vez.',
        allDone: '¡La torre cantó completa! Algo se movió detrás de la esfera del reloj…',
        open: 'Abrir la compuerta del reloj',
      },
      ok: '¡La compuerta detrás de la esfera se abre! La torre no se forzaba: se escuchaba.',
      hints: ['«Y cuarto» significa 15 minutos: el minutero apunta al 3.', 'Las cinco y cuarto: aguja corta en el 5, minutero en el 3.', 'Para las campanas, mira también los colores: cada ronda repite la anterior y agrega una campanada.'],
      coach: { title: 'Leer la torre', prompts: [
        ['¿Cómo leo un reloj de agujas?', 'La aguja corta marca la hora y la larga los minutos. Cada número del minutero vale 5 minutos: el 3 son 15 minutos.'],
        ['¿Contar o escuchar el orden?', 'Las marcas de tiza muestran que alguien contó campanadas. Pero la nota pide el ORDEN: cuál suena primero, cuál segunda…'],
      ] },
    },

    board: {
      labels: { who: '¿Quién trabó el engranaje?', why: '¿Qué intentaba hacer?', proof: '¿Qué lo demuestra?' },
      suspects: [
        { id: 'julian', name: 'Julián Vargas', role: 'Coleccionista (llegó primero en el radar)' },
        { id: 'keeper', name: 'El relojero de la torre', role: 'Cuida la máquina' },
        { id: 'crow', name: 'El cuervo del nido', role: 'Vive en la repisa' },
      ],
      motives: [
        { id: 'force', text: 'Mover las manecillas a la fuerza para abrir la torre' },
        { id: 'fix', text: 'Reparar el reloj' },
        { id: 'shiny', text: 'Llevarse cosas brillantes a su nido' },
      ],
      maxProofs: 2,
      guide: 'Elige quién, qué intentaba hacer y dos pruebas que lo unan a la máquina. Recuerda: llegar primero en el radar era solo una sospecha.',
      check(sel) {
        if (sel.who !== 'julian') return { ok: false, msg: 'Mira las pruebas que hablan de una persona: una hebra de ropa en el engranaje y un reloj de bolsillo caído. Un cuervo no usa chaleco ni reloj.' };
        if (sel.why !== 'force') return { ok: false, msg: 'Quién está bien. ¿El aceite y el engranaje trabado parecen una reparación cuidadosa o un intento a la fuerza?' };
        if (!sel.proof.includes('tweed') || !sel.proof.some((p) => ['watch', 'glove2'].includes(p))) return { ok: false, msg: 'Elige pruebas que lo unan a él: la hebra de tweed (su chaleco) y algo que perdió con la prisa.' };
        return { ok: true, msg: 'Deducción respaldada por evidencias.' };
      },
      hints: ['El chaleco de Julián en el radar era de tweed café.', 'Un relojero no forzaría su propia máquina.', 'Combina la hebra de tweed con el reloj de bolsillo (o con el guante del Caso 02).'],
    },
  },

  // Al confirmar la inspección: las 5 pistas y el guante del Caso 02 pasan al cuaderno.
  onSolve(id, c) {
    if (id === 'sala') [...REAL, 'glove2'].forEach((e) => { if (!c.m.evidence.includes(e)) c.m.evidence.push(e); });
  },
};

export default mission;
