import { fechaKey, fechaValida, id, parseFecha } from './constantes';

export const LIMITE_PREGUNTAS_ESTUDIO = 5000;
export const LIMITE_HISTORIAL_REPASOS = 100000;
export const RESULTADOS_REPASO = ['otra_vez', 'dificil', 'bien', 'facil'];
export const LIMITE_TEXTO_PREGUNTA = 10000;
export const LIMITE_TEXTO_RESPUESTA = 20000;

export const normalizarPreguntasEstudio = lista => (Array.isArray(lista) ? lista : []).slice(0, LIMITE_PREGUNTAS_ESTUDIO).map((valor, indice) => {
  const item = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  const pregunta = typeof item.pregunta === 'string' ? item.pregunta.trim().slice(0, LIMITE_TEXTO_PREGUNTA) : '';
  const respuesta = typeof item.respuesta === 'string' ? item.respuesta.trim().slice(0, LIMITE_TEXTO_RESPUESTA) : '';
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `pregunta-${indice}-${id()}`,
    asignaturaId: typeof item.asignaturaId === 'string' && item.asignaturaId ? item.asignaturaId : null,
    asignaturaNombre: typeof item.asignaturaNombre === 'string' ? item.asignaturaNombre.slice(0, 200) : '',
    notaId: typeof item.notaId === 'string' && item.notaId ? item.notaId : null,
    notaTitulo: typeof item.notaTitulo === 'string' ? item.notaTitulo.slice(0, 200) : '',
    tema: typeof item.tema === 'string' ? item.tema.trim().slice(0, 200) : '',
    pregunta,
    respuesta,
    creadaEn: Number.isFinite(item.creadaEn) ? item.creadaEn : Date.now(),
    proximaRevision: fechaValida(item.proximaRevision) ? item.proximaRevision : fechaKey(new Date()),
    intervaloDias: Math.max(0, Math.min(365, Math.round(Number(item.intervaloDias) || 0))),
    repeticiones: Math.max(0, Math.round(Number(item.repeticiones) || 0)),
    intentos: Math.max(0, Math.round(Number(item.intentos) || 0)),
    correctas: Math.max(0, Math.round(Number(item.correctas) || 0)),
    errores: Math.max(0, Math.round(Number(item.errores) || 0)),
    ultimoResultado: ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.ultimoResultado) ? item.ultimoResultado : null
  };
});


export const normalizarHistorialRepasos = lista => (Array.isArray(lista) ? lista : [])
  .slice(-LIMITE_HISTORIAL_REPASOS)
  .filter(item => item && typeof item === 'object' && !Array.isArray(item)
    && typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100
    && typeof item.preguntaId === 'string' && item.preguntaId.length > 0 && item.preguntaId.length <= 160
    && typeof item.asignaturaId === 'string' && item.asignaturaId.length > 0 && item.asignaturaId.length <= 160
    && fechaValida(item.fecha) && RESULTADOS_REPASO.includes(item.resultado))
  .map(item => ({ id: item.id, preguntaId: item.preguntaId, asignaturaId: item.asignaturaId, fecha: item.fecha, resultado: item.resultado }));

export const crearEventoRepaso = (pregunta, resultado, fecha = fechaKey(new Date())) => {
  if (!pregunta || typeof pregunta.id !== 'string' || typeof pregunta.asignaturaId !== 'string' || !pregunta.asignaturaId) {
    throw new Error('Solo se registra el repaso de una tarjeta vinculada a una asignatura.');
  }
  if (!RESULTADOS_REPASO.includes(resultado) || !fechaValida(fecha)) throw new Error('El evento de repaso no es válido.');
  return { id: id(), preguntaId: pregunta.id, asignaturaId: pregunta.asignaturaId, fecha, resultado };
};

export const crearPreguntaEstudio = ({ asignatura, nota, tema, pregunta, respuesta }, hoy = fechaKey(new Date())) => {
  const textoPregunta = String(pregunta || '').trim();
  const textoRespuesta = String(respuesta || '').trim();
  if (!textoPregunta || !textoRespuesta) throw new Error('Escribe una pregunta y su respuesta antes de guardar.');
  if (textoPregunta.length > LIMITE_TEXTO_PREGUNTA || textoRespuesta.length > LIMITE_TEXTO_RESPUESTA) throw new Error('El texto supera el límite permitido.');
  if (!asignatura || typeof asignatura.id !== 'string' || !asignatura.id.trim()) throw new Error('Selecciona una asignatura para guardar la pregunta.');
  if (nota && (!Array.isArray(asignatura.notas) || !asignatura.notas.some(item => item?.id === nota.id))) throw new Error('La nota debe pertenecer a la asignatura seleccionada.');
  return normalizarPreguntasEstudio([{
    id: id(), asignaturaId: asignatura?.id || null, asignaturaNombre: asignatura?.nombre || '',
    notaId: nota?.id || null, notaTitulo: nota?.titulo || '', tema, pregunta: textoPregunta,
    respuesta: textoRespuesta, creadaEn: Date.now(), proximaRevision: hoy
  }])[0];
};

export const actualizarPreguntaEstudio = (actual, valores) => {
  if (!actual || typeof actual.id !== 'string') throw new Error('No se encontró la pregunta que quieres editar.');
  const editada = crearPreguntaEstudio(valores, actual.proximaRevision);
  return {
    ...actual,
    asignaturaId: editada.asignaturaId,
    asignaturaNombre: editada.asignaturaNombre,
    notaId: editada.notaId,
    notaTitulo: editada.notaTitulo,
    tema: editada.tema,
    pregunta: editada.pregunta,
    respuesta: editada.respuesta
  };
};

export const obtenerPreguntasVencidas = (preguntas, hoy = fechaKey(new Date())) => normalizarPreguntasEstudio(preguntas)
  .filter(item => item.asignaturaId && item.pregunta && item.respuesta && item.proximaRevision <= hoy)
  .sort((a, b) => a.proximaRevision.localeCompare(b.proximaRevision) || a.creadaEn - b.creadaEn);

export const calificarPregunta = (pregunta, resultado, hoy = fechaKey(new Date())) => {
  if (!RESULTADOS_REPASO.includes(resultado)) throw new Error('La calificación no es válida.');
  const actual = normalizarPreguntasEstudio([pregunta])[0];
  const siguienteRepeticion = resultado === 'otra_vez' ? 0 : actual.repeticiones + 1;
  const anterior = actual.intervaloDias;
  let intervalo = resultado === 'otra_vez' ? 1
    : resultado === 'dificil' ? Math.max(1, Math.round(anterior * 1.2))
      : resultado === 'bien' ? (siguienteRepeticion === 1 ? 1 : siguienteRepeticion === 2 ? 3 : Math.round(anterior * 2.2))
        : (siguienteRepeticion === 1 ? 3 : siguienteRepeticion === 2 ? 6 : Math.round(anterior * 2.8));
  intervalo = Math.min(365, intervalo);
  const fecha = parseFecha(hoy);
  fecha.setDate(fecha.getDate() + intervalo);
  return {
    ...actual,
    proximaRevision: fechaKey(fecha),
    intervaloDias: intervalo,
    repeticiones: siguienteRepeticion,
    intentos: actual.intentos + 1,
    correctas: actual.correctas + (resultado === 'otra_vez' ? 0 : 1),
    errores: actual.errores + (resultado === 'otra_vez' ? 1 : 0),
    ultimoResultado: resultado
  };
};
