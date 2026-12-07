// Misión 01 · El cuaderno desaparecido
// Contenido narrativo, reglas y coordenadas del Caso 1. El motor (js/main.js)
// y los módulos de js/puzzles/ no contienen texto del caso: todo vive aquí.

const INITIAL = ['photo','log','cart','note'];
// Pistas de la biblioteca ya analizadas (pregunta corta después de encontrarlas)
const analyzed = (c) => INITIAL.every((id) => c.m.p.library?.an?.[id]);

// Fuente única de verdad de la ruta del archivo (Fase 1 tira a tira, Fase 2 tablero).
// Cada tira es solo desplazamiento relativo («3 casillas al norte», etc.): Cucho avanza
// desde donde quedó. La Fase 1 baraja los ids; la Fase 2 consume el mismo array.
const ROUTE = [
  { id: 't1', from: 'A9', dir: 'norte',  count: 3, to: 'A6', text: '3 casillas al norte' },
  { id: 't2', from: 'A6', dir: 'este',   count: 2, to: 'C6', text: '2 casillas al este' },
  { id: 't3', from: 'C6', dir: 'norte',  count: 2, to: 'C4', text: '2 casillas al norte' },
  { id: 't4', from: 'C4', dir: 'este',   count: 3, to: 'F4', text: '3 casillas al este' },
  { id: 't5', from: 'F4', dir: 'norte',  count: 2, to: 'F2', text: '2 casillas al norte' },
  { id: 't6', from: 'F2', dir: 'este',   count: 1, to: 'G2', text: '1 casilla al este: ¡el compartimento!' },
];

const mission = {
  id: 'm01',
  version: 1,
  number: '01',
  season: 'Temporada 1',
  title: 'El cuaderno desaparecido',
  pitch: 'Un cuaderno antiguo con una pista de los cinco secretos desapareció de la biblioteca. Observa, deduce y demuéstralo.',
  meta: '9 a 12 años · 20 a 30 minutos · sin cronómetro',
  maxXP: 310,
  completeOn: 'board',   // reto que marca el caso como resuelto (desbloquea la Misión 02)

  art: {
    hero:      { src: './assets/scenes/hero.webp',      w: 1376, h: 768, alt: 'Emilia, con su chaqueta de la Agencia 005, apoyada en su mesa de detective junto a Cucho' },
    hq:        { src: './assets/scenes/hq.webp',        w: 1376, h: 768, alt: 'Emilia lee un mensaje urgente en la central de la Agencia 005 mientras Cucho mira la lupa' },
    interview: { src: './assets/scenes/interview.webp', w: 1376, h: 768, alt: 'Emilia conversa en la sala de lectura con Inés, Mateo y Vera' },
    archive:   { src: './assets/scenes/archive.webp', w: 1376, h: 768, alt: 'Emilia y Cucho entran por la puerta blindada del archivo de resguardo, lleno de estanterías y cajas' },
    deduce:    { src: './assets/scenes/deduce.webp',  w: 1376, h: 768, alt: 'Emilia observa un tablero de corcho con fotos unidas por hilo rojo mientras Cucho mira desde la mesa' },
  },

  evidence: {
    photo: { code: 'E01', title: 'Fotografía de la vitrina', text: '17:10. El cuaderno está en la vitrina de la biblioteca. En la cubierta se ve la etiqueta C-12.' },
    log:   { code: 'E02', title: 'Registro de entrada',     text: '17:18. Inés, restauradora, firma su entrada a la sala de conservación.' },
    cart:  { code: 'E03', title: 'Fotografía del carro',    text: '17:20. Un carro de conservación sale de la sala. Sobre él se distingue el cuaderno C-12.' },
    note:  { code: 'E04', title: 'Nota cifrada',            text: '1 · 18 · 3 · 8 · 9 · 22 · 15. Al reverso: A=1, B=2, C=3… Z=26 (sin Ñ).' },
    order: { code: 'E05', title: 'Orden de conservación',   text: 'Firmada por Inés, 17:16: trasladar C-12 de la vitrina al archivo de resguardo por una filtración de agua. El encargado del archivo dejó el recorrido escrito en seis tiras; la corriente de aire las mezcló y Emilia las encadena contando casillas.' },
    book:  { code: 'E06', title: 'Cuaderno recuperado',     text: 'Encontrado en el compartimento G2 del archivo de resguardo. Etiqueta C-12 intacta; coincide con la foto de la vitrina.', img: './assets/items/notebook.webp' },
  },

  witnesses: {
    ines:  { name: 'Inés',  role: 'Restauradora',            tint: 'teal', text: '«Yo no entré a la sala de conservación después de las cinco. Estaba preparando materiales en mi taller».' },
    mateo: { name: 'Mateo', role: 'Bibliotecario',           tint: 'gold', text: '«A las 17:25 vi la vitrina vacía. Había gotas de agua en el techo. No vi quién retiró el cuaderno».' },
    vera:  { name: 'Vera',  role: 'Investigadora de mapas',  tint: 'rust', text: '«A las 17:20 vi un carro de conservación salir de la sala. No pude ver quién lo llevaba. Tomé una fotografía del carro».' },
  },

  skills: { observacion: 'Observación', lectura: 'Lectura comprensiva', logica: 'Lógica y secuencias', cripto: 'Criptografía', geografia: 'Orientación espacial', critico: 'Pensamiento crítico' },
  awards: { photo:[10,'observacion'], log:[10,'observacion'], cart:[10,'observacion'], note:[10,'observacion'], order:[10,'lectura'], book:[10,'observacion'], ines:[10,'lectura'], mateo:[10,'lectura'], vera:[10,'lectura'], timeline:[40,'logica'], cipher:[40,'cripto'], ruta:[20,'geografia'], maze:[40,'geografia'], board:[60,'critico'], transfer:[20,'critico'] },

  // ---------- Reglas ----------
  rules: {
    canTimeline: (c) => ['photo','log','cart'].every(c.has) && c.spoke('mateo'),
    canFinal: (c) => Object.keys(mission.evidence).every(c.has) && Object.keys(mission.witnesses).every(c.spoke) && ['timeline','cipher','ruta','maze'].every(k => c.m.solved[k]),
  },

  // Partidas v0.8.10/0.8.12: el encadenado de tiras no le vuelve a caer a quien ya avanzaba el
  // tablero o lo resolvió (Review Focus 1 / C1 del review): sin esto, canFinal queda
  // en falso permanente y el caso se bloquee. trail > 1 = partida no fresca.
  // Con la ruta ejecutada (0.8.13), un save con paseo a medias NO se migran: el paseo
  // concluye al recargar y concede solved.ruta (con su XP de logro) por sí mismo.
  migrateRuta(M) {
    if (M.solved?.ruta) return;
    const avanzada = ((M.p?.maze?.trail?.length ?? 0) > 1) && !M.p?.ruta?.exec;
    if (M.solved?.maze || M.solved?.board || avanzada) { M.solved = M.solved || {}; M.solved.ruta = true; }
  },

  tasks: [
    { label: 'Encontrar y analizar las 4 pistas iniciales', done: c => INITIAL.every(c.has) && analyzed(c) },
    { label: 'Entrevistar a los tres testigos',   done: c => Object.keys(mission.witnesses).every(c.spoke) },
    { label: 'Ordenar la cronología',             done: c => !!c.m.solved.timeline },
    { label: 'Descifrar la nota',                 done: c => !!c.m.solved.cipher },
    { label: 'Ordenar la orden de conservación',  done: c => !!c.m.solved.ruta },
    { label: 'Localizar y recuperar el cuaderno', done: c => c.has('book') },
    { label: 'Completar la flor de la verdad',    done: c => !!c.m.solved.board },
  ],

  // Siguiente acción pendiente: alimenta el indicador dorado de las pestañas.
  next(c) {
    const s = c.m.solved;
    if (!INITIAL.every(c.has)) return { scene: 'biblioteca', text: 'Explora la biblioteca y encuentra las cuatro pistas iniciales.' };
    if (!analyzed(c)) return { scene: 'biblioteca', text: 'Analiza cada pista: ¿qué nos dice?' };
    if (!Object.keys(mission.witnesses).every(c.spoke)) return { scene: 'entrevistas', text: 'Habla con los tres testigos.' };
    if (!s.timeline) return { scene: 'retos', text: 'Ordena la cronología de los hechos.' };
    if (!s.cipher) return { scene: 'retos', text: 'Descifra la nota que encontró Cucho.' };
    if (!c.has('order')) return { scene: 'archivo', text: 'Recoge la carpeta de conservación de Inés.' };
    if (!s.ruta) return { scene: 'archivo', text: 'Ordena las tiras de la orden de conservación.' };
    if (!s.maze) return { scene: 'archivo', text: 'Coloca las tiras: Cucho las ejecuta en el plano al instante.' };
    if (!c.has('book')) return { scene: 'archivo', text: 'Recoge el cuaderno C-12.' };
    if (!s.board) return { scene: 'deduccion', text: 'Haz florecer la flor de la verdad.' };
    if (!s.transfer) return { scene: 'deduccion', text: 'Responde el último desafío.' };
    return null;
  },

  generalHint(c) {
    const s = c.m.solved;
    if (s.board) return '¡El caso está resuelto! Revisa lo aprendido en Mi progreso.';
    if (!c.has('note')) return 'Revisa la escena de la biblioteca con calma. ¿Ves huellas de gato en el suelo?';
    if (!s.timeline) return 'Compara las horas de las fotografías y del registro.';
    if (!s.cipher) return 'Consulta el alfabeto de la agencia: cada letra tiene un número.';
    if (!c.has('book')) return 'La ruta ordenada por Emilia dice cómo llegar al compartimento del cuaderno.';
    return 'Reúne los testimonios y presenta una conclusión basada en evidencias.';
  },

  // ---------- Escenas ----------
  briefing: [
    { type: 'art', art: 'hq', caption: 'La central de operaciones' },
    { type: 'note', letter: true, face: 'cristian', title: 'Mensaje urgente de papá', text: '«Emi: sigo de expedición y no puedo volver todavía. El cuaderno C-12 de Don Aurelio desapareció de la biblioteca, y en sus páginas empieza el rastro de los cinco secretos. Te confío esta misión porque sé cómo miras las cosas: primero los hechos, después las conclusiones. Avísame en cada paso y cuida a Cucho. —Papá (Cristian Miranda)»' },
    { type: 'say', who: 'emi', mood: 'determinada', text: '¡Cucho, papá nos confió una misión! El cuaderno C-12 desapareció y en sus páginas empieza el rastro de los cinco secretos. Antes de sacar conclusiones, necesitamos hechos.' },
    { type: 'say', who: 'cucho', mood: 'jugueton', text: '¡Miau! Yo me encargo de revisar los lugares pequeños. Tú decides qué significa lo que encontremos.' },
    { type: 'note', title: 'Objetivo de la misión', text: 'Recuperar el cuaderno, averiguar qué ocurrió y demostrarlo con evidencias. No se trata de acusar a alguien sin pruebas.' },
  ],

  scenes: [
    {
      id: 'biblioteca', tab: 'Biblioteca', icon: 'books',
      title: 'La biblioteca del reloj', sub: 'Un lugar tranquilo, lleno de historias y pistas.',
      blocks: [
        { type: 'say', who: 'emi', mood: 'curiosa', text: 'La vitrina está vacía, pero aquí hay documentos y fotografías que podrían explicar lo que pasó. Toca los objetos brillantes de la escena para examinarlos.' },
        { type: 'puzzle', kind: 'hotspots', id: 'library' },
        { type: 'evidence', ids: INITIAL, title: 'Pistas de la biblioteca' },
        { type: 'actions', items: [ { label: 'Entrevistar a los testigos', go: 'entrevistas', primary: true, when: c => INITIAL.some(c.has) }, { label: 'Abrir el cuaderno', open: 'notebook' } ] },
      ],
    },
    {
      id: 'entrevistas', tab: 'Testigos', icon: 'chat-circle-dots',
      art: 'interview', caption: 'Sala de lectura',
      title: 'Tres versiones', sub: 'Una declaración puede ser verdadera, incompleta o contradictoria.',
      blocks: [
        { type: 'say', who: 'emi', mood: 'determinada', text: 'Voy a preguntar a cada persona. Que alguien parezca sospechoso no significa que sea responsable.' },
        { type: 'witnesses' },
        { type: 'say', who: 'emi', mood: 'curiosa', when: c => c.spoke('ines') && c.has('log'), text: 'Inés dice que no entró después de las cinco, pero el registro tiene su firma a las 17:18. Es una contradicción: una razón para seguir investigando, no una prueba.' },
        { type: 'actions', items: [ { label: 'Analizar la cronología', go: 'retos', primary: true }, { label: 'Volver a la biblioteca', go: 'biblioteca' } ] },
      ],
    },
    {
      id: 'retos', tab: 'Retos', icon: 'puzzle-piece',
      title: 'Ordenar y descifrar', sub: 'Usa tus evidencias. Puedes consultar la Biblioteca de conocimientos sin perder puntos.',
      blocks: [
        { type: 'say', who: 'emi', mood: 'determinada', text: 'Si ordenamos los hechos, podremos detectar contradicciones. Después descifraremos el mensaje que encontró Cucho.' },
        { type: 'puzzle', kind: 'timeline', id: 'timeline', title: 'Reconstruye la cronología', skill: 'Secuencias, lectura de horas y análisis de evidencias',
          requires: c => mission.rules.canTimeline(c), locked: { text: 'Necesitas E01, E02, E03 y el testimonio de Mateo.', go: 'biblioteca', label: 'Buscar evidencias' } },
        { type: 'puzzle', kind: 'cipher', id: 'cipher', title: 'Descifra el mensaje', skill: 'Correspondencia entre letras y números',
          requires: c => c.has('note'), locked: { text: 'Cucho necesita encontrar la nota E04 en la biblioteca.', go: 'biblioteca', label: 'Volver a explorar' } },
        { type: 'actions', items: [ { label: 'Entrar al Archivo', go: 'archivo', primary: true, when: c => c.m.solved.cipher }, { label: 'Biblioteca de conocimientos', go: 'estudio' } ] },
      ],
    },
    {
      id: 'archivo', tab: 'Archivo', icon: 'archive',
      art: 'archive', caption: 'Archivo de conservación',
      title: 'El archivo de resguardo', sub: 'La investigación continúa detrás de la puerta de conservación.',
      blocks: [
        { type: 'locked', when: c => !c.m.solved.cipher, text: 'La nota de Cucho tiene la clave de este lugar. Primero debemos descifrarla.', go: 'retos', label: 'Resolver el mensaje' },
        { type: 'say', who: 'emi', mood: 'curiosa', when: c => c.m.solved.cipher, text: 'Estamos en el archivo y hay una carpeta de conservación sobre la mesa. Inés dice que el encargado dejó instrucciones para llegar al compartimento.' },
        { type: 'say', who: 'ines', mood: 'preocupada', when: c => c.m.solved.cipher, text: 'Pueden revisar la sección autorizada, pero no toquen cajas cerradas ni crucen las zonas delimitadas: aquí se guardan documentos delicados.' },
        { type: 'collect', id: 'order', label: 'Recoger la carpeta de conservación de Inés', cta: '¡Toca aquí para recoger la carpeta de Inés!', when: c => c.m.solved.cipher },
        // Carpeta viva (0.8.14): tiras y plano viven lado a lado (.split); los `when` internos
        // siguen gobernar y el split tolera 1 hijo (p. ej. carpeta resuelta: el mapa solo).
        { type: 'split', when: c => c.has('order'), blocks: [
          { type: 'puzzle', kind: 'routeorder', id: 'ruta', title: 'Ordena la orden de conservación', skill: 'Coordenadas, puntos cardinales y deducción',
            when: c => !c.m.solved.maze && c.has('order'), requires: c => c.has('order') },
          { type: 'puzzle', kind: 'gridpath', id: 'maze', title: 'El plano del archivo', skill: 'Coordenadas, puntos cardinales y seguir instrucciones',
            when: c => c.has('order'), requires: c => true },
        ] },
        { type: 'collect', id: 'book', label: 'Recoger el cuaderno C-12', cta: '¡Toca aquí para recoger el cuaderno C-12!', when: c => c.m.solved.maze },
        { type: 'actions', when: c => c.m.solved.cipher, items: [ { label: 'Preparar la deducción', go: 'deduccion', primary: true, when: c => c.has('book') }, { label: 'Abrir el cuaderno', open: 'notebook' } ] },
      ],
    },
    {
      id: 'deduccion', tab: 'Deducción', icon: 'scales',
      art: 'deduce', caption: 'El informe de Emilia',
      title: 'La verdad del cuaderno', sub: 'Explica qué ocurrió y qué evidencias lo demuestran.',
      blocks: [
        { type: 'locked', when: c => !mission.rules.canFinal(c), title: 'La investigación aún no está completa', text: 'Recoge las seis evidencias, habla con los tres testigos y resuelve los tres retos. No necesitamos adivinar.', open: 'notebook', label: 'Revisar el cuaderno' },
        { type: 'say', who: 'emi', mood: 'determinada', when: c => mission.rules.canFinal(c) && !c.m.solved.board, text: 'Ya tenemos los hechos. Descubramos letra por letra por qué desapareció el cuaderno. Si una prueba ayuda, ¡úsala!' },
        { type: 'puzzle', kind: 'flower', id: 'board', title: 'La flor de la verdad', skill: 'Pensamiento crítico', when: c => mission.rules.canFinal(c), requires: c => mission.rules.canFinal(c) },
        { type: 'ending', when: c => c.m.solved.board },
        { type: 'puzzle', kind: 'choice', id: 'transfer', title: 'Un último desafío: aplica lo aprendido', skill: 'Transferencia', when: c => c.m.solved.board, requires: () => true },
        { type: 'actions', when: c => c.m.solved.board, items: [ { label: 'Ver mi progreso', go: 'progreso', primary: true }, { label: 'Volver a la Guarida', go: 'inicio' } ] },
      ],
    },
  ],

  ending: {
    title: '¡El cuaderno está a salvo!',
    paragraphs: [
      'Inés autorizó el traslado al archivo de resguardo para protegerlo de la filtración, y el encargado lo guardó en el compartimento G2. Su declaración contradijo el registro, pero la orden de conservación y el cuaderno hallado en G2 muestran que no fue un robo.',
      'Emilia le pide a Inés que avise de futuros traslados. Inés reconoce que debió informar al bibliotecario.',
    ],
    secret: { title: 'Secreto 1 descubierto', text: 'Dentro del cuaderno hay una llave dibujada y el código', code: '3196', img: './assets/items/key.webp', alt: 'Llave antigua dibujada en el cuaderno', question: '¿Qué abrirá?' },
    say: { who: 'emi', mood: 'feliz', text: '¡Lo conseguimos, Cucho! No solo encontramos el cuaderno: aprendimos a distinguir una sospecha de una prueba.' },
    call: {
      art: './assets/scenes/videollamada.webp', caption: 'Videollamada con papá', alt: 'Emilia conversa por videollamada con su papá, que levanta el pulgar desde una carpa de expedición, mientras Cucho mira la pantalla',
      lines: [
        { who: 'cristian', mood: 'orgulloso', text: '¡Bien hecho, Emi! Ahora cuéntame lo más importante: ¿cómo supiste que Inés no lo había robado?' },
        { who: 'emi', mood: 'feliz', text: 'Comparamos las horas y encontramos la orden de conservación. Una sospecha no basta: hacía falta una prueba.' },
        { who: 'cristian', mood: 'risa', text: '¡Esa es mi detective! Guarda bien el código 3196. Esa llave abre algo que lleva mucho tiempo cerrado…' },
      ],
    },
  },

  // ---------- Configuración de cada reto ----------
  puzzles: {
    library: {
      art: './assets/scenes/biblioteca.webp', w: 1376, h: 768, label: 'Biblioteca del reloj, con la vitrina vacía',
      spots: [
        { id: 'photo', x: 46.4, y: 72.7, cut: { src: './assets/scenes/biblioteca-cuts/photo.webp', x: 44.2, y: 68.0, w: 4.4, h: 9.5 }, label: 'Foto pegada en la vitrina', evidence: 'photo', who: 'emi', mood: 'curiosa', say: 'Una foto de las 17:10: el cuaderno C-12 todavía estaba en la vitrina.', analyze: { q: '¿Qué nos dice esta fotografía?', opts: ['Una hora: a las 17:10 el cuaderno seguía en la vitrina', 'Quién se llevó el cuaderno', 'Que el cuaderno estaba dañado'], correct: 0, ok: 'Exacto: la foto fija un momento. A las 17:10 el cuaderno todavía estaba ahí.', retry: 'Mira la hora anotada y lo que aparece en la foto. ¿Se ve a alguien llevándoselo?' } },
        { id: 'log',   x: 15.4, y: 78.1, cut: { src: './assets/scenes/biblioteca-cuts/log.webp', x: 7.6, y: 72.1, w: 15.6, h: 12.0 }, label: 'Registro abierto sobre el escritorio', evidence: 'log', who: 'emi', mood: 'determinada', say: 'El registro de entrada. Inés firmó a las 17:18 para entrar a la sala de conservación.', analyze: { q: '¿Qué dato importante tiene el registro?', opts: ['Que es un libro muy antiguo', 'Que Inés entró a la sala de conservación a las 17:18', 'Que Inés escribe con pluma'], correct: 1, ok: 'Bien: el registro dice quién entró y a qué hora. Guardemos ese dato para comparar.', retry: 'Busca una persona y una hora en el registro.' } },
        { id: 'cart',  x: 75.4, y: 57.1, cut: { src: './assets/scenes/biblioteca-cuts/cart.webp', x: 72.7, y: 53.5, w: 5.2, h: 7.2 }, label: 'Fotografía sobre la mesa de lectura', evidence: 'cart', who: 'emi', mood: 'curiosa', say: 'La foto de Vera: un carro de conservación con el cuaderno C-12 encima, a las 17:20.', analyze: { q: '¿Qué muestra la foto de Vera?', opts: ['Que Vera se llevó el cuaderno', 'Que el carro estaba vacío', 'Que a las 17:20 el cuaderno salió en un carro de conservación'], correct: 2, ok: 'Así es: la foto muestra adónde fue el cuaderno, pero no quién empujaba el carro.', retry: 'Fíjate en qué hay sobre el carro y en la hora. ¿Se ve quién lo lleva?' } },
        { id: 'note',  x: 75.9, y: 96.6, cut: { src: './assets/scenes/biblioteca-cuts/note.webp', x: 73.5, y: 94.9, w: 4.8, h: 3.4 }, label: 'Papel bajo el estante (Cucho lo revisa)', evidence: 'note', who: 'cucho', mood: 'jugueton', say: '¡Miau! Encontré un papel debajo del estante. Tiene números y una regla de conversión. Lo guardé en tu cuaderno.', analyze: { q: 'El papel tiene números y una regla A=1, B=2… ¿Qué puede ser?', opts: ['Un mensaje cifrado para descifrar', 'Una lista de compras', 'Un papel sin importancia'], correct: 0, ok: '¡Sí! Es un mensaje en clave. Lo descifraremos en los retos.', retry: 'La regla A=1, B=2… convierte números en letras. ¿Para qué serviría?' } },
        { id: 'clock', x: 17.4, y: 32.9, cut: { src: './assets/scenes/biblioteca-cuts/clock.webp', x: 14.9, y: 24.7, w: 5.1, h: 16.4 }, label: 'Reloj de pared', who: 'emi', mood: 'curiosa', say: 'El reloj marca las 17:45. Anotaré cada hora que encontremos, porque el tiempo también es una pista.' },
        { id: 'leak',  x: 50.7, y: 13.5, cut: { src: './assets/scenes/biblioteca-cuts/leak.webp', x: 43.6, y: 2.2, w: 14.2, h: 22.5 }, label: 'Mancha en el techo', who: 'emi', mood: 'curiosa', say: 'Hay una mancha de humedad en el techo y gotas sobre la vitrina. ¿Una filtración de agua?' },
      ],
    },

    timeline: {
      items: [
        { id: 'cart',  time: '17:20', label: 'Fotografía del carro con C-12' },
        { id: 'empty', time: '17:25', label: 'Mateo encuentra la vitrina vacía' },
        { id: 'photo', time: '17:10', label: 'Fotografía del cuaderno en la vitrina' },
        { id: 'log',   time: '17:18', label: 'Inés firma la entrada' },
      ],
      answer: ['photo','log','cart','empty'],
      guide: 'Toca los hechos en orden, del más antiguo al más reciente. Cada uno ocupará su lugar en la línea de tiempo. Toca un hecho colocado para quitarlo.',
      ok: '17:10, 17:18, 17:20, 17:25. El cuaderno desapareció entre la primera fotografía y el aviso de Mateo. La declaración de Inés contradice su registro de entrada.',
      retry: 'Todavía no. Compara las horas y reordena los hechos. No pierdes puntos por intentarlo.',
      hints: ['Busca las horas de cada evidencia.', 'Compara la hora de la fotografía de la vitrina con la hora en que Mateo vio la vitrina vacía. ¿Cuál es anterior?', 'Escribe mentalmente los cuatro minutos y ordénalos de menor a mayor; después elige las tarjetas que coinciden.'],
      coach: { title: 'Ordenar acontecimientos', prompts: [
        ['No entiendo qué debo hacer', 'Toca los hechos en orden, empezando por el que ocurrió primero. Cada uno se coloca en la línea de tiempo. Si te equivocas, toca el hecho colocado para quitarlo.'],
        ['¿Cómo comparo las horas?', 'Si todas las horas son 17, compara los minutos. Por ejemplo, 17:02 ocurre antes de 17:30.'],
        ['Estoy atascado', 'Compara los minutos de los cuatro hechos. Selecciona el menor que aún no hayas elegido y repite.'],
      ] },
    },

    cipher: {
      numbers: [1,18,3,8,9,22,15],
      answer: 'ARCHIVO',
      ok: 'ARCHIVO. El mensaje señala el siguiente lugar de investigación.',
      retry: 'Todavía no coincide con las siete letras. Revisa casilla por casilla: el número debe ser igual al de la letra elegida.',
      hints: ['Cada número corresponde a una letra del alfabeto.', 'Prueba con un ejemplo distinto: 3 · 1 · 19 · 1 forma CASA. Aplica la misma regla al mensaje.', 'Revisa cada casilla: el número debe ser igual al que aparece debajo de la letra elegida. No importa si todavía no reconoces la palabra.'],
      coach: { title: 'Descifrar un mensaje', prompts: [
        ['¿Cómo uso el descifrador?', 'Toca una casilla del mensaje. Luego elige la letra con ese número en el alfabeto. El cursor avanza solo. También puedes escribir en el campo de texto.'],
        ['¿Qué significa A=1?', 'Es una clave de sustitución: cada letra ocupa una posición. Por ejemplo, 3 · 1 · 19 · 1 forma CASA. No usamos Ñ en esta clave.'],
        ['No encuentro la siguiente letra', 'Mira el número de la casilla resaltada y busca ese mismo número debajo de una letra. No necesitas memorizar el alfabeto.'],
      ] },
    },

    // Fase 1 · «Ordena la orden de conservación» — las seis tiras de la orden E05 (canon: cap. 1 del libro).
    // La ruta ejecutada: el orden guardado es el que Cucho sigue en el tablero (route-exec.js).
    ruta: {
      tiras: ROUTE,
      answer: ['t1','t2','t3','t4','t5','t6'],   // referencia; ya no se valida: el plano es el juez
      execBoard: 'maze',
      guide: 'Toca las tiras para reconstruir la ruta; Cucho avanza en el plano de la derecha con cada tira que coloques. Toca una colocada para quitarla.',
      executing: 'Cucho está siguiendo la orden en el plano. La carpeta reacciona cuando termine…',
      reorderNote: 'El plano contestó: mira el paseo y reordena sin miedo.',
      intro: {
        title: 'La carpeta de Inés',
        paras: [
          'Inés abrió la carpeta de conservación y extrajo seis hojas sujetas con un clip. «El encargado del archivo anotó el recorrido hasta el compartimento: los pasillos del archivo de resguardo se parecen demasiado entre sí», explica.',
          'Al abrir la puerta, una corriente de aire revoloteó los papeles por todo el umbral. Cucho inmovilizó uno con la pata y Emilia reunió los otros cinco… aunque quedaron completamente mezclados.',
        ],
        quote: '—¡Fantástico —murmura Emilia—. Acabamos de convertir unas instrucciones perfectamente ordenadas en un acertijo.',
      },
      truco: {
        summary: 'El truco de Emilia',
        text: 'Cada tira avanza desde donde quedó Cucho: se lee la dirección y se cuentan las casillas. Si una tirada no funciona, quítala y prueba otra. ¡El plano es el juez!',
      },
      hints: ['Cuenta las casillas de la tira desde donde esté Cucho: norte es arriba y este es derecha', 'La primera tira avanza desde la entrada A9: tres al norte', 'El destino de una tira es la casilla donde arranca la siguiente: la cadena se comprueba viendo a Cucho caminar'],
      coach: { title: 'Ordenar la ruta', prompts: [
        ['¿Qué dice cada tira?', 'Las tiras indican solo una dirección y una cantidad de casillas, como «tres al norte». No llevan escrita la casilla de partida: Cucho avanza desde donde quedó.'],
        ['¿Cuál va primero?', 'La carpeta admite cualquier orden: coloca tiras y mira a Cucho. Si el paseo no llega a G2, quitas una y reordenas.'],
        ['Estoy atascada', 'Mira en qué casilla quedó Cucho con la última tira colocada. Prueba otra tira desde ahí y mira a dónde camina: si el paseo se corta, quítala y cambia. El plano es el juez.'],
      ] },
    },

    // El plano del archivo (9×9). Columnas A–I de oeste a este; filas 1–9 de norte a sur. La entrada es A9.
    // exec: 'ruta' — modo ejecución: el tablero revela el paseo que route-exec.js precalculó con el orden guardado.
    maze: {
      cols: ['A','B','C','D','E','F','G','H','I'], rows: [1,2,3,4,5,6,7,8,9], start: 'A9', goal: 'G2', fog: true, exec: 'ruta',
      steps: ROUTE.map((r) => ({ text: r.text, to: r.to })),   // modo libre canónico para saves migradas sin order
      shelves: ['B7','B8','D6','E6','B3','B4','D2','E2','H4','H5','H6','G7','H7','D8','E8','F8','A1','B1','I1','I2'],
      specials: { A5: 'charco', C3: 'charco', G4: 'charco', F1: 'charco', B5: 'raton', E3: 'raton', H2: 'raton', I9: 'viento', C8: 'escalera' },
      art: {
        bg: './assets/archivo/plano.webp', goal: './assets/archivo/cajon.webp',
        tokens: { cucho: './assets/archivo/cucho.webp', seguro: './assets/archivo/seguro.webp', charco: './assets/archivo/charco.webp', raton: './assets/archivo/raton.webp', viento: './assets/archivo/viento.webp', escalera: './assets/archivo/escalera.webp' },
      },
      texts: { stepsTitle: 'La ruta ordenada (E05)', open: 'Abrir el compartimento G2', opened: 'Compartimento abierto', arrived: '¡Llegamos al compartimento G2! Ábrelo para ver qué hay dentro.',
        exec: {
          avance: 'Cucho avanzó hasta {pos}: quedan {n} tiras por colocar. La carpeta sigue esperando.',
          blockedShelf: 'Una estantería corta la ruta: Cucho no puede pasar hacia {cell}. Volvamos a la carpeta con la orden a medias.',
          blockedEdge: 'Ahí termina el plano: Cucho no puede salir del archivo. La orden no llega al compartimento.',
          wind: '¡Una corriente de aire! Cucho vuelve a la entrada. La orden quedó a medias: revísamela en la carpeta.',
          passedGoal: '¡Ahí está el compartimento G2! Pero la orden no ha terminado: Cucho sigue ejecutando.',
          noGoalNote: '¡Ahí está el compartimento G2! Pero la orden sigue a medias: faltan tiras por colocar.',
          incomplete: 'La orden terminó en {pos}, no en G2. Volver a la carpeta no cuesta nada: reordena las tiras.',
          pending: 'La carpeta aún no tiene orden guardada: coloca las tiras y Cucho avanzará en el plano.',
          back: 'Volver a la carpeta',
          skip: 'Saltar animación',
          banner: 'Tira {n} de {t} en ejecución',
          tira: 'Tira {n}: {text}',
        } },
      hints: ['Norte es arriba y este es derecha, como en la brújula del plano.', 'Cuenta las casillas de una en una. Cada paso bien hecho termina en un sujetalibros dorado.', 'Si te desvías, no pasa nada: usa «Pista de Cucho» para ver dónde termina el paso actual.'],
      coach: { title: 'Leer el plano', prompts: [
        ['¿Dónde quedan norte y este?', 'Norte es arriba y este es derecha. La brújula del plano lo recuerda.'],
        ['¿Cómo leo una casilla?', 'Primero la letra (la columna) y después el número (la fila). La entrada es A9: columna A, fila 9.'],
      ] },
    },

    // La flor de la verdad: la conclusión letra por letra y luego las pruebas.
    board: {
      question: '¿Por qué desapareció el cuaderno de la vitrina?',
      word: 'FILTRACIÓN', petals: 5,
      stages: ['./assets/flor/etapa0.webp', './assets/flor/etapa1.webp', './assets/flor/etapa2.webp', './assets/flor/etapa3.webp', './assets/flor/etapa4.webp'],
      art: { petal: './assets/flor/petalo.webp', droop: './assets/flor/petalo-caido.webp', can: './assets/flor/regadera.webp' },
      aids: [
        { id: 'leak', seen: 'leak', label: 'Mancha del techo', reveals: 'F', text: 'La mancha del techo y las gotas: había agua cayendo sobre la vitrina.' },
        { id: 'order', ev: 'order', label: 'E05 · Orden de conservación', reveals: 'T', text: 'La orden de Inés dice: trasladar el cuaderno «por una filtración de agua».' },
        { id: 'cart', ev: 'cart', label: 'E03 · Foto del carro', reveals: 'C', text: 'Un carro de conservación sirve para proteger objetos, no para esconderlos.' },
        { id: 'book', ev: 'book', label: 'E06 · Cuaderno recuperado', reveals: 'N', text: 'El cuaderno estaba a salvo en el archivo de resguardo, lejos del agua.' },
      ],
      texts: { aids: '¿Atascada? Usa una prueba del cuaderno para revelar una letra:', complete: '¡FILTRACIÓN! El agua del techo ponía en peligro el cuaderno. Ahora comprobemos qué pasó.' },
      checks: [
        { id: 'who', q: '¿Quién autorizó el traslado del cuaderno?', opts: ['Mateo, el bibliotecario', 'Inés, la restauradora', 'Vera, la investigadora de mapas'], correct: 1, ok: 'Sí: Inés autorizó el traslado con su orden de conservación; el encargado del archivo lo guardó.', retry: 'Revisa quién firmó la orden de conservación. Haber visto algo no es lo mismo que hacerlo.' },
        { id: 'theft', q: '¿Fue un robo?', opts: ['Sí: Inés mintió, así que lo robó', 'No: lo trasladó para protegerlo del agua'], correct: 1, ok: 'Correcto. Inés se contradijo, y eso era una razón para investigar, no una prueba de robo.', retry: 'Una mentira o una contradicción es una sospecha. ¿Qué dicen la orden y el lugar donde apareció el cuaderno?' },
        { id: 'proofs', q: 'Elige las dos pruebas que lo demuestran', proofs: ['photo', 'log', 'cart', 'note', 'order', 'book'], need: ['order', 'book'], ok: 'Deducción respaldada: la orden explica por qué se movió y el cuaderno recuperado confirma dónde terminó.', wrong: 'Busca una prueba que explique la finalidad (un documento firmado) y otra que confirme dónde terminó el cuaderno.' },
      ],
      hints: ['Empieza por las vocales: casi todas las palabras tienen varias.', 'Piensa en la mancha del techo y en las gotas sobre la vitrina.', 'La orden de conservación dice la causa con todas sus letras.'],
      coach: { title: 'Pensar la conclusión', prompts: [
        ['¿Qué pasaba en el techo?', 'Había una mancha de humedad y caían gotas sobre la vitrina. ¿Cómo se llama cuando el agua se cuela?'],
        ['¿Por qué no fue un robo?', 'Porque hay una orden firmada que explica el traslado y el cuaderno apareció intacto en el archivo de resguardo.'],
      ] },
    },

    transfer: {
      question: 'En una nueva investigación, alguien acusa a una persona porque le parece nerviosa. ¿Qué debería hacer Emilia?',
      options: ['Buscar registros o documentos que puedan comprobar lo ocurrido', 'Acusar a la persona inmediatamente', 'Aceptar la opinión porque parece convincente'],
      correct: 0,
      ok: 'Conclusión: las afirmaciones necesitan evidencias verificables.',
      retry: 'Una opinión o impresión no basta. ¿Qué información podría comprobarse?',
      hints: ['Busca una evidencia que se pueda comprobar, no una impresión.'],
    },
  },

  // Poder que se gana al resolver el caso (se muestra en el cierre y en Mi progreso).
  power: { id: 'intuicion', title: '¡Nuevo poder: Intuición!', text: 'Desde ahora, cuando Cucho se concentra puede olfatear lo que cambió hace poco. En los próximos casos, la Intuición hará brillar las pistas recientes de una escena.', say: '¡Miau! Mis bigotes vibran cuando algo cambió hace poco. Úsala cuando estés atascada: después necesito una siesta para recargarla.' },

  // Gancho hacia la siguiente misión.
  unlocks: { mission: 'm02', item: 'key', code: '3196' },

  // Migración desde la partida guardada por la versión web 0.4.0.
  legacyKey: 'agencia005_mision01_v3',
  migrate(old) {
    const map = { code: 'cipher', map: 'maze', final: 'board', timeline: 'timeline', transfer: 'transfer' };
    const solved = {}, hints = {};
    for (const [k, v] of Object.entries(old.solved || {})) if (map[k]) solved[map[k]] = !!v;
    for (const [k, v] of Object.entries(old.hints || {})) if (map[k]) hints[map[k]] = v;
    const earned = (old.earned || []).map(id => map[id] || id);
    const tutor = {}; for (const [k, v] of Object.entries(old.tutor || {})) if (map[k]) tutor[map[k]] = v;
    return {
      mission: {
        started: !!old.started, evidence: old.evidence || [], talks: old.talks || [], solved, hints, earned, tutor,
        found: (old.evidence || []).filter(id => INITIAL.includes(id)),
        p: {
          timeline: { order: old.order || [] },
          cipher: { letters: Array.isArray(old.decoder) ? old.decoder.slice(0, 7) : Array(7).fill(''), cursor: old.decoderIndex || 0 },
          maze: undefined,
          board: undefined,
          transfer: old.transferChoice !== '' && old.transferChoice != null ? { pick: Number(old.transferChoice) } : undefined,
        },
      },
      academy: { done: old.academy || {}, pick: old.academyPick || {} },
      view: old.view && old.view !== 'cuaderno' ? old.view : 'inicio',
    };
  },
};

export default mission;
