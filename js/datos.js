// ─────────────────────────────────────────────────────────────
// LO ÚNICO QUE HAY QUE TOCAR PARA ACTUALIZAR LA PÁGINA.
// Hoy todo lo que dice "ejemplo" es inventado para mostrar el diseño: Thomas tiene que confirmarlo.
// Cuando los datos sean reales, poner ejemplo: false y desaparecen los avisos de muestra.
// ─────────────────────────────────────────────────────────────

/** Fecha que siempre queda en el futuro: en(3, 'sábado') = el sábado de aquí a unas 3 semanas. Para una fecha fija se escribe '2027-03-06'. */
export const en = (semanas, dia) => ({ semanas, dia });

export default {
  ejemplo: true,

  instagram: 'https://www.instagram.com/thomas._barber._/',
  usuario: '@thomas._barber._',
  whatsapp: null,                                    // solo números, con 56: '56912345678'. Si se llena, al reservar aparece "Avisar por WhatsApp"
  direccion: 'Av. Ejemplo 1234, Santiago',           // ejemplo

  // Horas de atención. null = cerrado
  horario: {                                         // ejemplo
    lunes: null,
    martes: ['10:00', '20:00'],
    miércoles: ['10:00', '20:00'],
    jueves: ['10:00', '20:00'],
    viernes: ['10:00', '20:00'],
    sábado: ['10:00', '18:00'],
    domingo: null,
  },
  colacion: ['14:00', '15:00'],                      // ejemplo
  bloque: 30,                                        // minutos que vale cada diente de la peineta
  cerrado: ['01-01', '05-01', '09-18', '09-19', '12-25'],   // mes-día en que no se atiende (feriados irrenunciables)

  // minutos: siempre un múltiplo de "bloque". alto: true pregunta dónde parte el degradado
  servicios: [                                       // precios y minutos de ejemplo
    { id: 'corte', nombre: 'Corte', minutos: 30, precio: 10000 },
    { id: 'degradado', nombre: 'Degradado', minutos: 60, precio: 13000, alto: true },
    { id: 'barba', nombre: 'Barba', minutos: 30, precio: 8000 },
    { id: 'completo', nombre: 'Degradado y barba', minutos: 90, precio: 19000, alto: true },
  ],

  cursos: [                                          // temario, precios, fechas y cupos de ejemplo
    {
      id: 'cero', nombre: 'Desde cero', imagen: 'curso-tijera.webp', precio: 240000, horas: 3, sillones: 6,
      para: 'Para quien nunca ha tomado una máquina. Partes con una cabeza de práctica y terminas haciendo un corte completo a una persona.',
      traer: ['Ganas de equivocarte', 'Polera que se pueda llenar de pelos', 'Las máquinas y tijeras las pone la barbería'],
      clases: [
        ['La máquina y sus peines', 'Qué hace cada número, cómo se toma, cómo se limpia y cómo se aceita. Desinfectar antes de tocar a nadie.'],
        ['Dividir la cabeza', 'Las zonas del corte y las líneas guía. Practicas en cabeza de maniquí.'],
        ['Tu primer degradado bajo', 'De la 3 a la 1, sin llegar a piel. Lento y parejo.'],
        ['Tijera sobre peineta', 'Para unir los lados con lo de arriba sin dejar escalón.'],
        ['El largo de arriba', 'Cortar en capas, sacar peso y dejar textura.'],
        ['Contornos', 'Patillas, nuca y orejas. Aquí se nota quién tiene pulso.'],
        ['Primer corte a una persona', 'Thomas al lado, tú con la máquina.'],
        ['Corte completo, solo', 'De la capa a la foto final. Thomas revisa cuando terminas.'],
      ],
      grupos: [{ id: 'cero-a', empieza: en(3, 'sábado'), hora: '10:00', tomados: [1, 2, 5] }, { id: 'cero-b', empieza: en(5, 'martes'), hora: '19:00', tomados: [3] }],
    },
    {
      id: 'degradado', nombre: 'Degradado', imagen: 'curso-maquina.webp', precio: 140000, horas: 3, sillones: 6,
      para: 'Para quien ya corta y quiere que no se note dónde cambia el largo. Puro degradado, cuatro clases, siempre con personas.',
      traer: ['Tu máquina, si tienes', 'Un modelo para la última clase'],
      clases: [
        ['Leer la cabeza', 'Remolinos, huesos y densidad: dónde conviene partir en cada persona.'],
        ['Bajo y medio', 'La palanca, medio peine y el movimiento de muñeca.'],
        ['Alto y a piel', 'De la 0 a la 3 en poco espacio, terminando con máquina de afeitar.'],
        ['Borrar la línea', 'Encontrar la marca que quedó y sacarla sin subir el degradado.'],
      ],
      grupos: [{ id: 'degradado-a', empieza: en(2, 'miércoles'), hora: '19:30', tomados: [1, 2, 3, 6] }, { id: 'degradado-b', empieza: en(6, 'sábado'), hora: '15:00', tomados: [] }],
    },
    {
      id: 'navaja', nombre: 'Barba y navaja', imagen: 'curso-navaja.webp', precio: 80000, horas: 3, sillones: 4,
      para: 'Dos tardes para perderle el miedo a la navaja: preparar la piel, elegir el ángulo y perfilar una barba completa.',
      traer: ['Nada: navaja y hojas nuevas incluidas'],
      clases: [
        ['Piel y ángulo', 'Toalla caliente, espuma y cómo estirar la piel. Practicas sobre un globo antes de pasar a una cara.'],
        ['Perfilado completo', 'Pómulo, bigote y cuello, en una persona.'],
      ],
      grupos: [{ id: 'navaja-a', empieza: en(4, 'viernes'), hora: '19:00', tomados: [2, 3] }],
    },
  ],
};
