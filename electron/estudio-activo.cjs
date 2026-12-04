const MAX_ASIGNATURAS_ESTUDIO = 10000;
const MAX_PREGUNTAS_ESTUDIO = 5000;
const MAX_HISTORIAL_REPASOS = 100000;
const MAX_BYTES_ESTUDIO = 50 * 1024 * 1024;

const texto = (valor, maximo, etiqueta, permitirVacio = false) => {
  if (typeof valor !== 'string' || valor.length > maximo || (!permitirVacio && !valor.trim())) {
    throw new Error(`${etiqueta} no es válido.`);
  }
  return valor;
};

const identificador = (valor, etiqueta) => texto(valor, 160, etiqueta);
const fechaCivilValida = valor => {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(0);
  fecha.setUTCHours(0, 0, 0, 0);
  fecha.setUTCFullYear(anio, mes - 1, dia);
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
};

function normalizarContextoEstudio(entrada = {}) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error('El estado de Estudio activo no es válido.');
  if (!Array.isArray(entrada.asignaturas) || entrada.asignaturas.length > MAX_ASIGNATURAS_ESTUDIO) throw new Error('La lista de asignaturas supera el límite permitido.');
  if (!Array.isArray(entrada.preguntas) || entrada.preguntas.length > MAX_PREGUNTAS_ESTUDIO) throw new Error('La lista de tarjetas supera el límite permitido.');
  if (entrada.historialRepasos !== undefined && (!Array.isArray(entrada.historialRepasos) || entrada.historialRepasos.length > MAX_HISTORIAL_REPASOS)) throw new Error('El historial de repasos supera el límite permitido.');

  const asignaturas = entrada.asignaturas.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Una asignatura de Estudio activo no es válida.');
    const notas = Array.isArray(item.notas) ? item.notas.slice(0, 20000).map(nota => ({
      id: identificador(nota?.id, 'El identificador de nota'),
      titulo: texto(nota?.titulo || 'Nota', 200, 'El título de nota', true)
    })) : [];
    return {
      id: identificador(item.id, 'El identificador de asignatura'),
      nombre: texto(item.nombre || 'Asignatura', 200, 'El nombre de asignatura'),
      notas
    };
  });

  const idsAsignaturas = new Set(asignaturas.map(item => item.id));
  const preguntas = entrada.preguntas.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Una tarjeta de Estudio activo no es válida.');
    if (item.asignaturaId !== null && item.asignaturaId !== undefined && typeof item.asignaturaId !== 'string') throw new Error('El vínculo de asignatura de una tarjeta no es válido.');
    return {
      id: identificador(item.id, 'El identificador de tarjeta'),
      asignaturaId: item.asignaturaId || null,
      asignaturaNombre: texto(item.asignaturaNombre || '', 200, 'El nombre de asignatura de tarjeta', true),
      notaId: typeof item.notaId === 'string' ? item.notaId : null,
      notaTitulo: texto(item.notaTitulo || '', 200, 'El título de nota de tarjeta', true),
      tema: texto(item.tema || '', 200, 'El tema de tarjeta', true),
      pregunta: texto(item.pregunta, 10000, 'El enunciado de tarjeta'),
      respuesta: texto(item.respuesta, 20000, 'La respuesta de tarjeta'),
      creadaEn: Number.isFinite(item.creadaEn) ? item.creadaEn : 0,
      proximaRevision: texto(item.proximaRevision || '', 10, 'La fecha de repaso', true),
      intervaloDias: Math.max(0, Math.min(365, Math.round(Number(item.intervaloDias) || 0))),
      repeticiones: Math.max(0, Math.round(Number(item.repeticiones) || 0)),
      intentos: Math.max(0, Math.round(Number(item.intentos) || 0)),
      correctas: Math.max(0, Math.round(Number(item.correctas) || 0)),
      errores: Math.max(0, Math.round(Number(item.errores) || 0)),
      ultimoResultado: ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.ultimoResultado) ? item.ultimoResultado : null
    };
  });
  const historialRepasos = (entrada.historialRepasos || []).filter(item => item && typeof item === 'object' && !Array.isArray(item)
    && typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100
    && typeof item.preguntaId === 'string' && item.preguntaId.length > 0 && item.preguntaId.length <= 160
    && typeof item.asignaturaId === 'string' && idsAsignaturas.has(item.asignaturaId)
    && fechaCivilValida(item.fecha)
    && ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.resultado))
    .map(item => ({ id: item.id, preguntaId: item.preguntaId, asignaturaId: item.asignaturaId, fecha: item.fecha, resultado: item.resultado }));
  const asignaturaId = typeof entrada.asignaturaId === 'string' && idsAsignaturas.has(entrada.asignaturaId) ? entrada.asignaturaId : null;
  const contexto = {
    asignaturas, preguntas, historialRepasos, asignaturaId,
    tema: typeof entrada.tema === 'string' && entrada.tema.length <= 80 ? entrada.tema : 'Violeta nocturno'
  };
  if (Buffer.byteLength(JSON.stringify(contexto), 'utf8') > MAX_BYTES_ESTUDIO) throw new Error('El estado de Estudio activo supera el límite de 50 MB.');
  return contexto;
}

function normalizarAccionEstudio(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error('La acción de Estudio activo no es válida.');
  const idTarjeta = entrada.preguntaId === undefined ? undefined : identificador(entrada.preguntaId, 'El identificador de tarjeta');
  if (entrada.tipo === 'crear' || entrada.tipo === 'editar') {
    const valores = entrada.valores;
    if (!valores || typeof valores !== 'object' || Array.isArray(valores)) throw new Error('Los datos de tarjeta no son válidos.');
    return {
      tipo: entrada.tipo,
      ...(idTarjeta ? { preguntaId: idTarjeta } : {}),
      asignaturaId: identificador(valores.asignaturaId, 'El identificador de asignatura'),
      notaId: valores.notaId === null || valores.notaId === undefined || valores.notaId === '' ? null : identificador(valores.notaId, 'El identificador de nota'),
      tema: texto(valores.tema || '', 200, 'El tema de tarjeta', true),
      pregunta: texto(valores.pregunta, 10000, 'El enunciado de tarjeta'),
      respuesta: texto(valores.respuesta, 20000, 'La respuesta de tarjeta')
    };
  }
  if (entrada.tipo === 'importar') {
    if (!Array.isArray(entrada.operaciones) || !entrada.operaciones.length || entrada.operaciones.length > MAX_PREGUNTAS_ESTUDIO) throw new Error('El lote de tarjetas no es válido.');
    const asignaturaId = identificador(entrada.asignaturaId, 'El identificador de asignatura');
    const operaciones = entrada.operaciones.map(item => {
      if (!item || typeof item !== 'object' || Array.isArray(item) || !['crear', 'actualizar'].includes(item.tipo)) throw new Error('Una operación de importación no es válida.');
      return {
        tipo: item.tipo,
        ...(item.tipo === 'actualizar' ? { preguntaId: identificador(item.preguntaId, 'El identificador de tarjeta') } : {}),
        asignaturaId,
        notaId: item.notaId === null || item.notaId === undefined || item.notaId === '' ? null : identificador(item.notaId, 'El identificador de nota'),
        tema: texto(item.tema || '', 200, 'El tema de tarjeta', true),
        pregunta: texto(item.pregunta, 10000, 'El enunciado de tarjeta'),
        respuesta: texto(item.respuesta, 20000, 'La respuesta de tarjeta')
      };
    });
    return { tipo: 'importar', asignaturaId, operaciones };
  }
  if (entrada.tipo === 'calificar') {
    if (!['otra_vez', 'dificil', 'bien', 'facil'].includes(entrada.resultado)) throw new Error('La calificación de tarjeta no es válida.');
    return { tipo: entrada.tipo, preguntaId: identificador(idTarjeta, 'El identificador de tarjeta'), resultado: entrada.resultado };
  }
  if (entrada.tipo === 'eliminar') return { tipo: entrada.tipo, preguntaId: identificador(idTarjeta, 'El identificador de tarjeta') };
  throw new Error('La acción de Estudio activo no está permitida.');
}

module.exports = { normalizarContextoEstudio, normalizarAccionEstudio };
