// Qué botones de la barra de apuntes caben en una sola línea. Los que no, pasan
// a «Más opciones». El orden es de más a menos usado.
export const ANCHOS_BARRA = {
  deshacer: 30, rehacer: 30, negrita: 30, cursiva: 30, subrayado: 30, estilo: 108, formula: 30, forma: 30, imagen: 30, color: 46,
  vinetas: 30, numerada: 30, tamano: 46, tabla: 30, enlace: 30, parrafo: 46, tachado: 30, buscar: 30, limpiar: 30,
  sangriaMas: 30, sangriaMenos: 30, superindice: 30, subindice: 30, linea: 30, salto: 30, tareas: 30
};
// «Más opciones» y los separadores siempre ocupan sitio.
const RESERVA = 30 + 40;

export const botonesVisibles = disponible => {
  const visibles = new Set();
  let libre = (Number(disponible) || 0) - RESERVA;
  for (const [id, ancho] of Object.entries(ANCHOS_BARRA)) {
    if (ancho > libre) break;
    libre -= ancho;
    visibles.add(id);
  }
  return visibles;
};
