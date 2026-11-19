AGENTE EMILIA & CUCHO · WEB 0.6.1
=================================

PUBLICACIÓN
Sitio estático, sin compilación. Publica la carpeta completa (no solo index.html) en un alojamiento HTTPS:
Vercel (sin framework ni comando de compilación), Cloudflare Pages o Netlify Drop.
Los archivos _headers (Netlify/Cloudflare) y vercel.json evitan que index.html y sw.js queden en caché.

PRUEBA LOCAL
En esta carpeta: python -m http.server 8000 y visita http://localhost:8000
Importante: desde 0.5.0 el juego usa módulos JavaScript, así que NO funciona abriendo index.html con doble clic (file://).

ESTRUCTURA
index.html              Estructura de la página y diálogos (cuaderno, ajustes, ficha, visor de imágenes)
styles-050.css          Estilos (fuentes locales Baloo 2 + Atkinson Hyperlegible en assets/fonts)
js/main.js              Motor: vistas, pestañas, panel lateral, acciones. No contiene texto del caso.
js/core/store.js        Guardado: agencia005_global (Academia, XP, sonido) + agencia005_m01, agencia005_m02...
js/core/audio.js        Sonidos sintetizados con Web Audio (sin archivos MP3). Se silencian desde la barra superior.
js/core/fx.js           Animaciones: toast +XP, evidencia que vuela al cuaderno, barras, celebración final.
js/core/ui.js           Piezas comunes: diálogos con expresiones de Emilia y Cucho, botones, evidencias.
js/core/icons.js        Iconos Phosphor (licencia MIT).
js/puzzles/             Retos reutilizables: hotspots, timeline, cipher, maze, deduction-board, choice
                        y cucho-runner (minijuego de carrera en <canvas>).
js/missions/flash-01.js Misión Relámpago «¡Atrapa la pista!»: textos, recompensa (+30 XP) y dificultad (tuning).
js/content/academy.js   Academia 005 (compartida por todas las misiones).
js/missions/mission-01.js  TODO el contenido del Caso 1: textos, evidencias, testigos, pistas, reglas, coordenadas.
js/missions/index.js    Lista de misiones. La Misión 02 aparece bloqueada hasta resolver la 01.
sw.js                   Modo sin conexión. Caché: agencia005-web-061.
Los archivos app-040.js, styles-040.css y pwa-040.js ya no se usan; se pueden borrar.

PARTIDAS ANTERIORES
Si la niña ya jugó la versión 0.4.0 en el mismo navegador y dirección, su progreso se migra automáticamente.

CÓMO MEJORAR LAS ILUSTRACIONES
Las escenas actuales (interview, archive, deduce, hq) son miniaturas de unos 190 px. Para que se vean nítidas,
reemplaza el archivo en assets/ por una versión de 1200x675 o 1200x800 (.webp) y actualiza w y h en
mission-01.js (bloque art). El diseño se adapta solo a la proporción y permite ampliarlas al tocarlas.
La biblioteca explorable es una ilustración vectorial (js/missions/art/library-m01.js) de 1200x675. Si se crea
una ilustración raster, conserva la posición de los objetos (o ajusta x, y en puzzles.library.spots, en %):
  vitrina con foto 50%,59%  · registro en escritorio 22%,72%  · foto en mesa de lectura 73%,75%
  papel bajo el estante 91%,70%  · reloj 36%,19%  · mancha en el techo 51%,9%
Después cambia "art" de esa escena por la ruta de la imagen (por ejemplo './assets/library-hd.webp').
Las expresiones de los personajes (assets/cast) y los objetos (assets/items) se recortaron de sheet.webp.

CÓMO AÑADIR LA MISIÓN 02
1. Copia js/missions/mission-01.js como mission-02.js y cambia id: 'm02', textos, evidencias y retos.
2. En js/missions/index.js importa la misión, ponla en def y cambia ready a true.
3. Añade los archivos nuevos a FILES en sw.js y sube el nombre de la caché (agencia005-web-061).

PRIVACIDAD Y LÍMITES
Sin cuentas, analítica, anuncios ni llamadas a IA. El progreso se guarda solo en el navegador del dispositivo
y puede perderse al limpiar los datos del sitio. Funciona sin conexión después de la primera visita completa.

CRITERIOS DE PRUEBA
- Abrir en móvil: sin scroll horizontal; tocar los objetos de la biblioteca; descifrar escribiendo y tocando.
- Completar Academia y Misión 01 probando errores y ayudas (no se pierde XP).
- Mover a Cucho con la brújula y con las flechas del teclado.
- Recargar y confirmar el progreso. Activar modo avión y volver a abrir.
- Instalar desde Safari y Chrome Android.

MISIÓN RELÁMPAGO «¡ATRAPA LA PISTA!»
Minijuego de carrera lateral con Cucho (unos 45 segundos). Aparece como tarjeta destacada en la Guarida y se
desbloquea al resolver el Caso 01 (cambia `requires` en flash-01.js para abrirla desde el inicio).
Controles: tocar la pantalla o el botón Saltar (doble salto en el aire), deslizar hacia abajo o mantener Agacharse.
Teclado: Espacio o flecha arriba, flecha abajo, P para pausar. 3 vidas; las galletas doradas dan impulso.
La primera victoria guarda +30 XP; las siguientes guardan el mejor tiempo. Para afinar la dificultad edita `tuning`.

ILUSTRACIONES DE GOOGLE FLOW (PERSECUCIÓN 01)
Los originales (videos y PNG/JPG de Flow) están en fuentes-flow/ y NO se publican (.vercelignore).
El juego usa las versiones procesadas en assets/flash/r01/: fondo magenta quitado, ciclo de carrera de Cucho
(10 cuadros) y poses en cat.webp, cielo/árboles/suelo repetibles, obstáculos, galletas y mapas.
Las medidas de cada sprite están en `theme` dentro de js/missions/flash-01.js. Si una imagen falta,
el juego vuelve automáticamente al dibujo vectorial.
En Cloudflare Pages o Netlify Drop, publica sin la carpeta fuentes-flow.

ESCENAS ILUSTRADAS Y VIDEO (0.5.4)
assets/scenes/: portada (hero), Academia, central (hq), testigos (interview) y biblioteca explorable (library),
en 1376x768. Los hotspots de la biblioteca están en mission-01.js (puzzles.library.spots, en %).
assets/video/r01-intro.mp4: escena de apertura de la persecución. Es el clip D1 de Flow recortado: se quitó el tramo
4,2 s a 5,35 s (aparecía un segundo gato) y se unió con una ráfaga de viento. Se ve la primera vez; después queda
el botón «Ver la escena». Los videos no se guardan en la caché sin conexión: si no cargan, el juego empieza directo.
Las miniaturas antiguas (assets/hero.webp, hq.webp, interview.webp, library.webp) y js/missions/art/library-m01.js
ya no se usan.

VERSIÓN 0.6.1 · CASO 02 + INSPECCIÓN AVANZADA
- js/puzzles/scene-inspection.js: escena con objetos ocultos, Intuición (3 s, recarga 14 s; 7 s con 4 pistas reales),
  ficha con Guardar/Descartar, bandeja de 5 ranuras con reemplazo, aviso de Cucho cada 25 s (70 % chiste que
  descarta un distractor, 30 % o tras 60 s sin avances: señala una pista real). Configurable desde la misión.
- js/puzzles/dial-lock.js: cerradura de engranajes (código 3196 en el Caso 02).
- js/missions/mission-02.js: Caso 02 jugable. La escena del Salón del Relojero es un SVG PROVISIONAL
  (js/missions/art/salon-m02.js); al llegar la ilustración de Flow, cambia `art` y ajusta x/y de los 10 objetos.
  El desenlace y el Secreto 2 son una propuesta: revísalos.
- Cargas de Intuición: cada victoria repetida en «¡Atrapa la pista!» da +1 (máximo 3). Se gastan para recargar
  la Intuición al instante.
- Video de inicio: siempre silenciado; los diálogos son globos de cómic definidos en flash-01.js (cinema.lines).
- Las imágenes del corredor llevan versión (theme.v en flash-01.js). Si regeneras cat.webp, sube ese número.

INSPECCIÓN 0.6.2
- Aviso de Cucho: viñeta dentro de la escena (Cucho) y luego barra de cómic con la respuesta de Emilia.
- Lupa (botón «Lupa»): con mouse sigue al cursor; en celular aparece encima del dedo al arrastrar.
- «Ampliar»: escena a pantalla completa (Escape o «Cerrar» para volver).
- Intuición: dos pulsos (medio y tenue). Si un objeto tiene `cut: { src, x, y, w }` en mission-02.js
  (recorte PNG/WebP con fondo transparente, posición y ancho en % de la escena), ese recorte se superpone
  y su contorno brilla en dorado en lugar del destello redondo.

Web 0.7.0
- Persecución de Cucho: al entrar desde otra pestaña siempre empieza de cero, con el video de la pista volando,
  luego la viñeta de Emilia, la de Cucho y el botón «¡A correr!» (Cucho jugando de fondo). «Saltar escena» y
  tocar las viñetas adelantan. La pausa tiene «Empezar de nuevo».
- Academia por caso: js/content/academy.js → `academies` (m01, m02…). Cada caso tiene sus 5 entrenamientos;
  la Biblioteca de conocimientos suma los temas del caso (studyByMission). Los id de lección no se repiten.

Web 0.7.7
- Personajes nuevos en el elenco (js/core/ui.js → CAST): cristian (orgulloso, curioso, risa, preocupado) y
  cesar (serio, impaciente, sorprendido, orgulloso). Se usan con say('cristian', 'orgulloso', '…').
- Bloque 'note' acepta face: 'cristian' (cara en lugar del ícono) y letter: true (estilo carta).
- ending.call: videollamada al cerrar un caso (imagen + líneas de diálogo). Caso 1 la usa.
- Escenas de inspección armadas por partes: fuentes-flow/scripts/torre.py une la sala vacía con las hojas de
  objetos de Flow a escala real y genera assets/scenes/torre.webp + torre-cuts/*.webp (x, y, w en %).

Web 0.7.8
- Caso 1 · biblioteca rehecha por partes (fuentes-flow/scripts/biblioteca.py). hotspots.js acepta cut: { src, x, y, w, h }:
  el objeto destella cada pocos segundos mientras falta, queda con contorno dorado al revisarlo y la zona tocable cubre
  todo el objeto (mínimo 40 px). Las pistas sin cut siguen usando el círculo de siempre.

Web 0.8.1 · Fase A del recorrido (lore.md, sección 5)
- Prólogo (js/content/prologue.js): 4 viñetas + videollamada con Cristian y «¡Acepto la misión!». Se ve la primera
  vez (G.prologue); las partidas ya empezadas no lo ven de forma automática. «Ver el prólogo otra vez» en la Guarida.
- Guarida = escritorio con un sobre por caso (nuevo, en curso, resuelto, bloqueado) y fichas de Cucho/final.
  Abrir un sobre nuevo rompe el sello y lleva al Entrenamiento. G.opened guarda los sobres abiertos.
  El mapa de la temporada quedó plegado debajo.
- Navegación: Guarida + «ruta del caso» (Entrenamiento y etapas; las no alcanzadas aparecen con candado).
- Entrenamiento (antes Academia) muestra «Lo que trae el sobre» y el acceso directo a la misión.
- seasonCard(): casos resueltos, XP y nivel de la temporada y habilidades del caso; aparece en Mi progreso y en el cierre.

Web 0.8.2 · La Guarida es de la Agencia, no de un caso
- Vistas de la Agencia (Guarida, Desafíos rápidos, Mi progreso, Biblioteca, El Gato): navegación propia y panel lateral
  con la temporada completa. La ruta del caso solo aparece dentro de un caso (Entrenamiento y etapas).
- Cuaderno de Emilia en la Guarida: pruebas y testimonios de todos los casos abiertos, agrupados por caso.
- Biblioteca de conocimientos: todos los temas de la temporada (studyAll), con la etiqueta del caso.
- Mi progreso: temporada, nivel, cargas de Intuición y un bloque por caso con sus habilidades.
- Desafíos rápidos: El Gato de Cucho (js/puzzles/cucho-gato.js), ¡Atrapa el plano! y el Radar (bloqueado hasta el duelo).
  El Gato: clásico o gato infinito (máx. 3 fichas, la más antigua parpadea antes de irse), dificultad distraído/curioso/
  detective (minimax con 12 % de error), al mejor de 3 rondas; ganar la partida da +1 carga de Intuición (máx. 3).
  Teclado: flechas + Enter/Espacio; cada jugada se anuncia («fila 1, columna 2»).

Web 0.8.3 · Fase B (Caso 01)
- Biblioteca: cada pista encontrada trae una pregunta corta de análisis (hotspots.js → spot.analyze). Hay que
  analizarlas para avanzar; sin castigo por error.
- Archivo: «El plano del archivo» (js/puzzles/grid-path.js), 9×9 con estanterías, sujetalibros seguros y casillas
  especiales (charco, ratón, corriente de aire, escalera). Instrucciones en la orden E05. Se juega con flechas,
  botones o tocando la casilla vecina. «Pista de Cucho» ilumina el destino del paso.
- Deducción: «La flor de la verdad» (js/puzzles/word-flower.js) con FILTRACIÓN; las pruebas del cuaderno revelan
  letras; tras 5 errores Cucho riega la flor. Luego: ¿quién?, ¿fue un robo? y las dos pruebas (E05 y E06).
- Poder Intuición: mission.power, se activa al resolver el caso (G.powers) y se muestra en el cierre y Mi progreso.
- Escritorio: tras el Caso 01 aparece «¡El plano se vuela!» con el botón a la persecución.
- Los retos reemplazados normalizan partidas viejas con fix(st, cfg, solved).

Web 0.8.5 · Fase C (Caso 02)
- Inés (assets/cast/ines*.webp) en el elenco; los testigos con «face» muestran su retrato.
- Entrenamiento 2: práctica de la Intuición y «Ordenar con pistas» (6 lecciones).
- Escena nueva «Inés»: declaración + reto «Cruzar el testimonio con las pruebas» (choice «when»).
- Cerradura (dial-lock.js): cfg.set limita las cifras (3·1·9·6), cfg.verses muestra el verso al reverso de cada pista,
  las ruedas en su lugar quedan verdes y fijas al probar. Respuesta 6193. fix() adapta partidas con la cerradura 0-9.
- Cierre del Caso 02 con videollamada: «Esa brújula… ten mucho cuidado, Emi. No eres la única que la busca».

Web 0.8.6 · Fase D (duelo «El rastreo de la Torre»)
- js/puzzles/signal-radar.js: buscaminas amable sobre un mapa antiguo. Cada partida elige al azar uno de los mapas
  (assets/radar/mapa1.webp, mapa2.webp; agregar más en MAPS con su área y la posición de la torre) y genera
  interferencias, balizas y ruta nuevas. Primera casilla segura; interferencia = 2 s de estática (sin perder);
  marcar con botón, clic derecho, mantener presionado o tecla M; barra de señal caliente/frío; las balizas se
  tocan directamente. Tutorial 3×3 la primera vez (G.tut.radar).
- Modo historia (vista «duelo», nodo d01 entre el bloque 1 y 2): la señal desconocida va siempre un paso adelante,
  llega primero y se dibuja su ruta cruzando 2 interferencias; viñeta de Julián (assets/cast/julian-*.webp).
- Modo libre (vista «radar», en Desafíos rápidos al completar el duelo): Fácil 8×5, Medio 11×6, Difícil 15×8;
  ganar da +1 carga de Intuición.

Web 0.8.7 · Caso 03 «El misterio de la Torre del Reloj» (js/missions/mission-03.js)
- Se abre tras el duelo d01. Sala de máquinas (inspección con Intuición sobre assets/scenes/torre.webp + torre-cuts).
- js/puzzles/bells.js: reloj analógico (fijar 5:15 con ±1 h y ±5 min) + secuencia de campanas (3 rondas, Web Audio
  sfx.bell(n) y las campanas se iluminan; un error solo pide escuchar otra vez).
- Deducción con el tablero (Julián / forzar / hebra de tweed + reloj o guante del Caso 02).
- Cierre: ending.comic (viñeta de Julián en la torre), Secreto 3 lente ámbar (assets/items/lente-ambar.webp,
  definitivo de Flow desde Web 0.8.8) y videollamada con Cristian («¿Vargas?…»).
- Academia del Caso 03 (5 lecciones) y 3 temas en la Biblioteca de conocimientos.

Web 0.8.8 – 0.8.9
- Lente ámbar definitivo (assets/items/lente-ambar.webp; alternativa de lado en lente-ambar-lado.webp).
- Reloj del Caso 03: las agujas se dibujan con transform="rotate(a 100 100)" (igual en todos los navegadores) y
  quedan fijas al aceptar la hora; una partida guardada con las agujas movidas se corrige al dibujar.

Web 0.8.10
- Duelo «El rastreo de la Torre»: segundos después de que aparece el punto naranja de la señal desconocida,
  el radar se pausa y una viñeta de Emilia dice «¡Alguien más está rastreando nuestra misma frecuencia!»;
  el botón «Continuar» devuelve al juego (una vez por partida; en Desafíos rápidos no pasa).
- Apellidos en las presentaciones: Emilia Miranda, Cristian Miranda, Julián Vargas (antes «Varga») y César Vargas.
  En el diálogo entre los niños siguen llamándose por su nombre de pila.
- Ambientación: la historia pasa en el pueblo costero de Puerto Bruma (prólogo, radar y desafío del radar).

NOVELA · carpeta /libro (revisión 2026-11-16, pendiente de corrección del autor)
===============================================================================
La novela (Agencia_005_Los_Cinco_Secretos_Novela-v2.docx), canon del lore (lore.md §1.4), se está
reescribiendo por capítulos en libro/*.md (carta, prólogo y caps. 1–4 revisados; faltan 5+).

Pendiente para la próxima sesión — verificar en libro/*.md que quedaron aplicadas:
1. «Torre del Relojero» → «Torre del Reloj» (cap. 4, líneas ~29, 157, 361, 373).
2. Debut de Julián con apellido completo: «Julián Vargas. Coleccionista.» (cap. 4, ~línea 277);
   la narración puede seguir usando «Julián» (regla del trato entre pares, lore.md §2).
3. Guarida en el ático de la biblioteca (coherente con el juego): prólogo (~141) «A unas calles de allí…»
   y cap. 1 (~79) «La biblioteca estaba a pocas calles de la Guarida…»; ojo con el cap. 2, que ya la
   conecta directo al jardín de la biblioteca.
4. Timeline del Caso 02: la novela usa golpe «ayer cerca de las cinco» + segunda visita con el té tibio
   por la mañana (cap. 3, ~195 y ~203). El juego dice «hoy cerca de las cinco» (mission-02:33,185).
   Si se valida la versión del libro, actualizar lore.md §5.6 + mission-02 y subir versión (Web 0.8.11).
5. «ciudad» → «pueblo» (prólogo ~5 y ~23; cap. 2 ~257; cap. 4 ~243) y «Soy Emilia Miranda» en el prólogo.

Cosas de la novela que quedaron bien y valdría canonizar en lore.md §1.4 cuando el libro esté cerrado:
estatua de Don Aurelio en el jardín (sombrero de bronce, «zapatos enormes»), el jardinero y el perro
Tito, el canal de rastreo por el que Julián escribe a Emilia (foto + mensajes), Inés gestionando el
permiso de la Torre con su encargado, la campana lejana al volver del jardín (presagio del Caso 03),
la flor *FILTRACIÓN* como maceta de actividades de la biblioteca, y el punto naranja que aparece
recién tras la primera baliza.

El juego quedó en Web 0.8.10 (caché agencia005-web-090). Siguiente tarea del juego: Cucho 02 «¡Atrapa el lente!».
