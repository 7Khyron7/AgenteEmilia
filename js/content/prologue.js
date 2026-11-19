// Prólogo de la temporada: se muestra la primera vez, antes de entrar a la Guarida.
// Las viñetas avanzan solas (según el largo del texto) o con «Siguiente».
export default {
  panels: [
    {
      img: './assets/scenes/prologo-aurelio.webp', pos: '55% 45%',
      alt: 'Don Aurelio, un anciano de barba blanca, guarda un gran atlas en un compartimento secreto del piso, junto a un mapa de Puerto Bruma con cinco puntos dorados',
      text: 'Hace más de cien años, Don Aurelio Valdés —cartógrafo, relojero y explorador— escondió su mayor tesoro en un pueblo costero llamado Puerto Bruma: el Gran Atlas. Para protegerlo, repartió la clave en cinco secretos.',
    },
    {
      img: './assets/scenes/prologo-veinte.webp', pos: '50% 40%',
      alt: 'Dos exploradores en silueta tiran cada uno de una mitad de una nota que se rasga, junto a un reloj de pie',
      text: 'Hace veinte años, dos exploradores estuvieron muy cerca de lograrlo. Pero discutieron, la nota de Don Aurelio se rasgó en dos… y cada uno siguió su camino.',
    },
    {
      img: './assets/scenes/guarida.webp', pos: '50% 70%',
      alt: 'La Guarida de la Agencia 005 en el ático de la biblioteca, con Cucho durmiendo en un puf',
      text: 'Hoy, en el ático de la biblioteca, la Agencia 005 tiene dos integrantes: Emilia, de 11 años, y Cucho, su gato detective.',
    },
    {
      img: './assets/scenes/videollamada.webp', pos: '50% 35%',
      alt: 'Emilia contesta una videollamada de su papá, que está en una carpa de expedición',
      text: 'Y una tarde cualquiera… suena una videollamada.',
    },
  ],
  call: [
    { who: 'cristian', mood: 'orgulloso', text: '¡Emi! Sigo en la expedición, pero encontré algo importante: el rastro de Don Aurelio empieza aquí, en nuestra biblioteca. Y el primer paso es un cuaderno antiguo… que acaba de desaparecer.' },
    { who: 'emi', mood: 'curiosa', text: '¿El rastro de los cinco secretos? ¿De verdad, papá?' },
    { who: 'cristian', mood: 'curioso', text: 'De verdad. Te dejé un sobre en la Guarida con todo lo que sé. Recuerda: primero los hechos, después las conclusiones. ¿Aceptas la misión, Emi?' },
  ],
};
