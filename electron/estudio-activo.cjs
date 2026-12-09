const MAX_ASIGNATURAS_ESTUDIO = 10000;
const MAX_PREGUNTAS_ESTUDIO = 5000;
const MAX_HISTORIAL_REPASOS = 100000;
const MAX_BYTES_ESTUDIO = 50 * 1024 * 1024;
const TIPOS_EJERCICIO = ['recordar', 'explicar', 'comparar', 'resolver', 'aplicar'];

const texto = (valor, maximo, etiqueta, permitirVacio = false) => {
  if (typeof valor !== 'string' || valor.length > maximo || (!permitirVacio && !valor.trim())) {
    throw new Error(`${etiqueta} no es válido.`);
  }
  return valor;
};

const identificador = (valor, etiqueta) => texto(valor, 160, etiqueta);
const normalizarTipoEjercicio = valor => {
  const tipo = valor || 'recordar';
  if (!TIPOS_EJERCICIO.includes(tipo)) throw new Error('El tipo de ejercicio no es válido.');
  return tipo;
};
const normalizarImagenesTarjeta = (imagenes, etiqueta) => {
  if (imagenes === undefined) return [];
  if (!Array.isArray(imagenes) || imagenes.length > 4) throw new Error(`${etiqueta} supera el máximo de 4 imágenes.`);
  return imagenes.map(imagen => {
    if (typeof imagen !== 'string' || !/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]*={0,2}$/.test(imagen)) throw new Error(`${etiqueta} contiene un formato de imagen no permitido.`);
    const bytes = Math.floor(imagen.slice(imagen.indexOf(',') + 1).length * 3 / 4);
    if (bytes > 2 * 1024 * 1024) throw new Error('Cada imagen de tarjeta debe ocupar como máximo 2 MB.');
    return imagen;
  });
};
const normalizarMediosTarjeta = (pregunta, respuesta) => {
  const imagenesPregunta = normalizarImagenesTarjeta(pregunta, 'La pregunta');
  const imagenesRespuesta = normalizarImagenesTarjeta(respuesta, 'La respuesta');
  const bytes = [...imagenesPregunta, ...imagenesRespuesta].reduce((total, imagen) => total + Math.floor(imagen.slice(imagen.indexOf(',') + 1).length * 3 / 4), 0);
  if (bytes > 8 * 1024 * 1024) throw new Error('Las imágenes de una tarjeta no pueden superar 8 MB en total.');
  return { imagenesPregunta, imagenesRespuesta };
};
const normalizarOclusiones = lista => {
  if (lista === undefined) return [];
  if (!Array.isArray(lista) || lista.length > 100) throw new Error('La tarjeta contiene demasiadas regiones de oclusión.');
  return lista.filter(item => item && ['rect', 'ellipse', 'polygon', 'text'].includes(item.tipo)).map(item => {
    const porcentaje = valor => Number.isFinite(Number(valor)) ? Math.max(0, Math.min(1, Number(valor))) : 0;
    const points = Array.isArray(item.points) ? item.points.slice(0, 200).filter(p => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))).map(p => ({ x: porcentaje(p.x), y: porcentaje(p.y) })) : [];
    return { tipo: item.tipo, top: porcentaje(item.top), left: porcentaje(item.left), width: porcentaje(item.width), height: porcentaje(item.height), rx: porcentaje(item.rx), ry: porcentaje(item.ry), angle: Number.isFinite(Number(item.angle)) ? Math.max(-360, Math.min(360, Number(item.angle))) : 0, points, texto: texto(item.texto || '', 300, 'La etiqueta de oclusión', true) };
  });
};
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
      notas,
      ...(typeof item.semestreId === 'string' && item.semestreId ? { semestreId: identificador(item.semestreId, 'El identificador de semestre') } : {}),
      ...(typeof item.semestreNombre === 'string' ? { semestreNombre: texto(item.semestreNombre, 200, 'El nombre de semestre', true) } : {}),
      ...(item.tipoMazo === 'proyecto' && typeof item.proyectoId === 'string' ? {
        tipoMazo: 'proyecto', proyectoId: identificador(item.proyectoId, 'El identificador de proyecto'),
        bloqueId: typeof item.bloqueId === 'string' && item.bloqueId ? identificador(item.bloqueId, 'El identificador de bloque') : null,
        contextoMazoId: identificador(item.contextoMazoId || item.id, 'El identificador del mazo de proyecto'), proyectoNombre: texto(item.proyectoNombre || item.nombre, 200, 'El nombre de proyecto'),
        proyectoArchivado: item.proyectoArchivado === true, proyectoCompletado: item.proyectoCompletado === true
      } : {})
    };
  });

  const idsAsignaturas = new Set(asignaturas.map(item => item.id));
  const preguntas = entrada.preguntas.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Una tarjeta de Estudio activo no es válida.');
    if (item.asignaturaId !== null && item.asignaturaId !== undefined && typeof item.asignaturaId !== 'string') throw new Error('El vínculo de asignatura de una tarjeta no es válido.');
    const mazoProyecto = item.proyectoId !== null && item.proyectoId !== undefined
      ? asignaturas.find(mazo => mazo.id === item.asignaturaId && mazo.tipoMazo === 'proyecto') : null;
    const vinculoProyectoValido = Boolean(mazoProyecto && mazoProyecto.proyectoId === item.proyectoId
      && (mazoProyecto.bloqueId || null) === (item.bloqueId || null)
      && (mazoProyecto.contextoMazoId || mazoProyecto.id) === item.contextoMazoId);
    const vinculoProyectoReasignable = item.proyectoId !== null && item.proyectoId !== undefined && !vinculoProyectoValido;
    return {
      id: identificador(item.id, 'El identificador de tarjeta'),
      asignaturaId: vinculoProyectoReasignable ? null : item.asignaturaId || null,
      asignaturaNombre: texto(vinculoProyectoReasignable ? `Proyecto no disponible · ${item.asignaturaNombre || ''}`.slice(0, 200) : item.asignaturaNombre || '', 200, 'El nombre de asignatura de tarjeta', true),
      proyectoId: vinculoProyectoValido ? identificador(item.proyectoId, 'El identificador de proyecto') : null,
      bloqueId: vinculoProyectoValido && typeof item.bloqueId === 'string' ? identificador(item.bloqueId, 'El identificador de bloque') : null,
      contextoMazoId: vinculoProyectoValido && typeof item.contextoMazoId === 'string' ? texto(item.contextoMazoId, 220, 'El identificador del mazo', true) : null,
      notaId: typeof item.notaId === 'string' ? item.notaId : null,
      notaTitulo: texto(item.notaTitulo || '', 200, 'El título de nota de tarjeta', true),
      tema: texto(item.tema || '', 200, 'El tema de tarjeta', true),
      pista: texto(item.pista || '', 1000, 'La pista de tarjeta', true),
      tipoEjercicio: TIPOS_EJERCICIO.includes(item.tipoEjercicio) ? item.tipoEjercicio : 'recordar',
      pregunta: texto(item.pregunta, 10000, 'El enunciado de tarjeta'),
      respuesta: texto(item.respuesta, 20000, 'La respuesta de tarjeta'),
      ...normalizarMediosTarjeta(item.imagenesPregunta, item.imagenesRespuesta),
      oclusionesPregunta: normalizarOclusiones(item.oclusionesPregunta),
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
    && ((typeof item.asignaturaId === 'string' && idsAsignaturas.has(item.asignaturaId)) || typeof item.contextoNombre === 'string' && item.contextoNombre.length > 0)
    && fechaCivilValida(item.fecha)
    && ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.resultado))
    .map(item => ({ id: item.id, preguntaId: item.preguntaId, asignaturaId: typeof item.asignaturaId === 'string' ? item.asignaturaId : null, proyectoId: typeof item.proyectoId === 'string' ? item.proyectoId : null, bloqueId: typeof item.bloqueId === 'string' ? item.bloqueId : null, contextoMazoId: typeof item.contextoMazoId === 'string' ? item.contextoMazoId : null, contextoNombre: typeof item.contextoNombre === 'string' ? item.contextoNombre.slice(0, 200) : '', fecha: item.fecha, resultado: item.resultado }));
  const asignaturaId = typeof entrada.asignaturaId === 'string' && idsAsignaturas.has(entrada.asignaturaId) ? entrada.asignaturaId : null;
  const contexto = {
    asignaturas, preguntas, historialRepasos, asignaturaId,
    tema: typeof entrada.tema === 'string' && entrada.tema.length <= 80 ? entrada.tema : 'Violeta nocturno',
    estiloControles: ['clasico', 'plano', 'moderno'].includes(entrada.estiloControles) ? entrada.estiloControles : 'clasico',
    tipografia: ['lato', 'noto-sans', 'academica'].includes(entrada.tipografia) ? entrada.tipografia : 'lato',
    escalaTexto: Math.max(85, Math.min(125, Math.round(Number(entrada.escalaTexto) || 100))),
    reducirMovimiento: entrada.reducirMovimiento === true
  };
  if (Buffer.byteLength(JSON.stringify(contexto), 'utf8') > MAX_BYTES_ESTUDIO) throw new Error('El estado de Estudio activo supera el límite de 50 MB.');
  return contexto;
}

function combinarContextoEstudio(entrada, anterior) {
  const fuente = { ...(entrada || {}) };
  if (fuente.historialRepasos === undefined && Array.isArray(anterior?.historialRepasos)) {
    fuente.historialRepasos = anterior.historialRepasos;
  }
  return normalizarContextoEstudio(fuente);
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
      pista: texto(valores.pista || '', 1000, 'La pista de tarjeta', true),
      tipoEjercicio: normalizarTipoEjercicio(valores.tipoEjercicio),
      pregunta: texto(valores.pregunta, 10000, 'El enunciado de tarjeta'),
      respuesta: texto(valores.respuesta, 20000, 'La respuesta de tarjeta'),
      ...normalizarMediosTarjeta(valores.imagenesPregunta, valores.imagenesRespuesta),
      oclusionesPregunta: normalizarOclusiones(valores.oclusionesPregunta)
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
        pista: texto(item.pista || '', 1000, 'La pista de tarjeta', true),
        tipoEjercicio: normalizarTipoEjercicio(item.tipoEjercicio),
        pregunta: texto(item.pregunta, 10000, 'El enunciado de tarjeta'),
        respuesta: texto(item.respuesta, 20000, 'La respuesta de tarjeta'),
        ...normalizarMediosTarjeta(item.imagenesPregunta, item.imagenesRespuesta),
        oclusionesPregunta: normalizarOclusiones(item.oclusionesPregunta)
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

module.exports = { normalizarContextoEstudio, combinarContextoEstudio, normalizarAccionEstudio };
