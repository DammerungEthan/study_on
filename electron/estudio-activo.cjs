const { tr } = require('./i18n.cjs');
const MAX_ASIGNATURAS_ESTUDIO = 10000;
const MAX_PREGUNTAS_ESTUDIO = 5000;
const MAX_HISTORIAL_REPASOS = 100000;
const MAX_BYTES_ESTUDIO = 50 * 1024 * 1024;
const TIPOS_EJERCICIO = ['recordar', 'explicar', 'comparar', 'resolver', 'aplicar'];

const texto = (valor, maximo, etiqueta, permitirVacio = false) => {
  if (typeof valor !== 'string' || valor.length > maximo || (!permitirVacio && !valor.trim())) {
    throw new Error(tr('{0} no es válido.', etiqueta));
  }
  return valor;
};

const identificador = (valor, etiqueta) => texto(valor, 160, etiqueta);
const normalizarTipoEjercicio = valor => {
  const tipo = valor || 'recordar';
  if (!TIPOS_EJERCICIO.includes(tipo)) throw new Error(tr('El tipo de ejercicio no es válido.'));
  return tipo;
};
const normalizarImagenesTarjeta = (imagenes, etiqueta) => {
  if (imagenes === undefined) return [];
  if (!Array.isArray(imagenes) || imagenes.length > 4) throw new Error(tr('{0} supera el máximo de 4 imágenes.', etiqueta));
  return imagenes.map(imagen => {
    if (typeof imagen !== 'string' || !/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]*={0,2}$/.test(imagen)) throw new Error(tr('{0} contiene un formato de imagen no permitido.', etiqueta));
    const bytes = Math.floor(imagen.slice(imagen.indexOf(',') + 1).length * 3 / 4);
    if (bytes > 2 * 1024 * 1024) throw new Error(tr('Cada imagen de tarjeta debe ocupar como máximo 2 MB.'));
    return imagen;
  });
};
const normalizarMediosTarjeta = (pregunta, respuesta) => {
  const imagenesPregunta = normalizarImagenesTarjeta(pregunta, 'La pregunta');
  const imagenesRespuesta = normalizarImagenesTarjeta(respuesta, 'La respuesta');
  const bytes = [...imagenesPregunta, ...imagenesRespuesta].reduce((total, imagen) => total + Math.floor(imagen.slice(imagen.indexOf(',') + 1).length * 3 / 4), 0);
  if (bytes > 8 * 1024 * 1024) throw new Error(tr('Las imágenes de una tarjeta no pueden superar 8 MB en total.'));
  return { imagenesPregunta, imagenesRespuesta };
};
const normalizarOclusiones = lista => {
  if (lista === undefined) return [];
  if (!Array.isArray(lista) || lista.length > 100) throw new Error(tr('La tarjeta contiene demasiadas regiones de oclusión.'));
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
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error(tr('El estado de Estudio activo no es válido.'));
  if (!Array.isArray(entrada.asignaturas) || entrada.asignaturas.length > MAX_ASIGNATURAS_ESTUDIO) throw new Error(tr('La lista de asignaturas supera el límite permitido.'));
  if (!Array.isArray(entrada.preguntas) || entrada.preguntas.length > MAX_PREGUNTAS_ESTUDIO) throw new Error(tr('La lista de tarjetas supera el límite permitido.'));
  if (entrada.historialRepasos !== undefined && (!Array.isArray(entrada.historialRepasos) || entrada.historialRepasos.length > MAX_HISTORIAL_REPASOS)) throw new Error(tr('El historial de repasos supera el límite permitido.'));

  const normalizarFuentes = (lista, nombre) => {
    if (lista === undefined) return [];
    if (!Array.isArray(lista) || lista.length > MAX_ASIGNATURAS_ESTUDIO) throw new Error(tr('La lista de {0} supera el límite permitido.', nombre));
    return lista.map(item => ({ id: identificador(item?.id, `El identificador de ${nombre}`), nombre: texto(item?.nombre || nombre, 200, `El nombre de ${nombre}`), ...(typeof item?.semestreId === 'string' ? { semestreId: identificador(item.semestreId, 'El identificador de semestre') } : {}), ...(typeof item?.semestreNombre === 'string' ? { semestreNombre: texto(item.semestreNombre, 200, 'El nombre de semestre', true) } : {}), ...(item?.archivado === true ? { archivado: true } : {}) }));
  };
  const materias = normalizarFuentes(entrada.materias, 'materia');
  const proyectos = normalizarFuentes(entrada.proyectos, 'proyecto');
  const proyectosPorId = new Map(proyectos.map(item => [item.id, item]));
  const materiasPorId = new Map(materias.map(item => [item.id, item]));
  const asignaturas = entrada.asignaturas.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(tr('Una asignatura de Estudio activo no es válida.'));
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
        bloqueId: null,
        contextoMazoId: identificador(item.contextoMazoId || item.id, 'El identificador del mazo de proyecto'), proyectoNombre: texto(item.proyectoNombre || item.nombre, 200, 'El nombre de proyecto'),
        proyectoArchivado: item.proyectoArchivado === true, proyectoCompletado: item.proyectoCompletado === true
      } : item.tipoMazo === 'personal' ? {
        tipoMazo: 'personal',
        vinculoTipo: item.vinculoTipo === 'proyecto' && proyectosPorId.has(item.vinculoId) || item.vinculoTipo === 'asignatura' && materiasPorId.has(item.vinculoId) ? item.vinculoTipo : null,
        vinculoId: (item.vinculoTipo === 'proyecto' && proyectosPorId.has(item.vinculoId) || item.vinculoTipo === 'asignatura' && materiasPorId.has(item.vinculoId)) ? identificador(item.vinculoId, 'El identificador vinculado') : null,
        ...(typeof item.semestreId === 'string' && item.semestreId ? { semestreId: identificador(item.semestreId, 'El identificador de semestre') } : {}),
        ...(typeof item.semestreNombre === 'string' ? { semestreNombre: texto(item.semestreNombre, 200, 'El nombre de semestre', true) } : {})
      } : {})
    };
  });

  const crearMazoVinculo = entrada.crearMazoVinculo && typeof entrada.crearMazoVinculo === 'object' ? {
    tipo: ['asignatura', 'proyecto'].includes(entrada.crearMazoVinculo.tipo) ? entrada.crearMazoVinculo.tipo : null,
    id: typeof entrada.crearMazoVinculo.id === 'string' ? entrada.crearMazoVinculo.id.slice(0, 160) : null,
    nombre: typeof entrada.crearMazoVinculo.nombre === 'string' ? entrada.crearMazoVinculo.nombre.slice(0, 200) : ''
  } : null;

  const idsAsignaturas = new Set(asignaturas.map(item => item.id));
  const preguntas = entrada.preguntas.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(tr('Una tarjeta de Estudio activo no es válida.'));
    if (item.asignaturaId !== null && item.asignaturaId !== undefined && typeof item.asignaturaId !== 'string') throw new Error(tr('El vínculo de asignatura de una tarjeta no es válido.'));
    if (item.mazoId !== null && item.mazoId !== undefined && (typeof item.mazoId !== 'string' || !item.mazoId.trim() || item.mazoId.length > 160)) throw new Error(tr('El identificador del mazo de una tarjeta no es válido.'));
    if (item.mazoId && item.asignaturaId && item.mazoId !== item.asignaturaId) throw new Error(tr('La tarjeta contiene identificadores de mazo incompatibles. Vuelve a guardar el perfil desde la versión anterior.'));
    const mazoIdTarjeta = item.mazoId || item.asignaturaId || null;
    const mazoAsignado = asignaturas.find(mazo => mazo.id === mazoIdTarjeta) || null;
    const mazoProyectoLegado = mazoAsignado?.tipoMazo === 'proyecto' && item.proyectoId !== null && item.proyectoId !== undefined
      && mazoAsignado.proyectoId === item.proyectoId
      && (mazoAsignado.bloqueId || null) === (item.bloqueId || null)
      && (mazoAsignado.contextoMazoId || mazoAsignado.id) === item.contextoMazoId;
    const mazoPersonalProyecto = mazoAsignado?.tipoMazo === 'personal' && mazoAsignado.vinculoTipo === 'proyecto'
      && mazoAsignado.vinculoId && proyectosPorId.has(mazoAsignado.vinculoId);
    const vinculoProyectoValido = Boolean(mazoProyectoLegado || mazoPersonalProyecto);
    const mazoAsignadoValido = Boolean(mazoAsignado);
    const vinculoProyectoReasignable = item.proyectoId !== null && item.proyectoId !== undefined && !vinculoProyectoValido && !mazoAsignadoValido;
    const proyectoIdNormalizado = mazoPersonalProyecto ? mazoAsignado.vinculoId : vinculoProyectoValido ? item.proyectoId : null;
    const contextoMazoNormalizado = mazoPersonalProyecto ? mazoAsignado.id : vinculoProyectoValido ? item.contextoMazoId : mazoAsignadoValido ? mazoAsignado.id : null;
    return {
      id: identificador(item.id, 'El identificador de tarjeta'),
      mazoId: vinculoProyectoReasignable ? null : mazoIdTarjeta,
      asignaturaId: vinculoProyectoReasignable ? null : mazoIdTarjeta,
      asignaturaNombre: texto(vinculoProyectoReasignable ? `Proyecto no disponible · ${item.asignaturaNombre || ''}`.slice(0, 200) : item.asignaturaNombre || '', 200, 'El nombre de asignatura de tarjeta', true),
      proyectoId: proyectoIdNormalizado ? identificador(proyectoIdNormalizado, 'El identificador de proyecto') : null,
      bloqueId: mazoProyectoLegado && typeof item.bloqueId === 'string' ? identificador(item.bloqueId, 'El identificador de bloque') : null,
      contextoMazoId: contextoMazoNormalizado ? texto(contextoMazoNormalizado, 220, 'El identificador del mazo', true) : null,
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
      ultimoResultado: ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.ultimoResultado) ? item.ultimoResultado : null,
      // Sin este campo la ventana de mazos no distingue una tarjeta en aprendizaje.
      aprendizajeHasta: Number.isFinite(item.aprendizajeHasta) && item.aprendizajeHasta > 0 ? item.aprendizajeHasta : null
    };
  });
  for (const evento of entrada.historialRepasos || []) {
    if (!evento || typeof evento !== 'object' || Array.isArray(evento)) continue;
    if (evento.mazoId !== null && evento.mazoId !== undefined && (typeof evento.mazoId !== 'string' || !evento.mazoId.trim() || evento.mazoId.length > 160)) throw new Error(tr('El identificador del mazo de un repaso no es válido.'));
    if (evento.mazoId && evento.asignaturaId && evento.mazoId !== evento.asignaturaId) throw new Error(tr('El repaso contiene identificadores de mazo incompatibles.'));
  }
  const historialRepasos = (entrada.historialRepasos || []).filter(item => item && typeof item === 'object' && !Array.isArray(item)
    && typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100
    && typeof item.preguntaId === 'string' && item.preguntaId.length > 0 && item.preguntaId.length <= 160
    && ((typeof (item.mazoId || item.asignaturaId) === 'string' && idsAsignaturas.has(item.mazoId || item.asignaturaId)) || typeof item.contextoNombre === 'string' && item.contextoNombre.length > 0)
    && fechaCivilValida(item.fecha)
    && ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.resultado))
    .map(item => ({ id: item.id, preguntaId: item.preguntaId, mazoId: typeof (item.mazoId || item.asignaturaId) === 'string' ? (item.mazoId || item.asignaturaId) : null, asignaturaId: typeof (item.mazoId || item.asignaturaId) === 'string' ? (item.mazoId || item.asignaturaId) : null, proyectoId: typeof item.proyectoId === 'string' ? item.proyectoId : null, bloqueId: typeof item.bloqueId === 'string' ? item.bloqueId : null, contextoMazoId: typeof item.contextoMazoId === 'string' ? item.contextoMazoId : null, contextoNombre: typeof item.contextoNombre === 'string' ? item.contextoNombre.slice(0, 200) : '', fecha: item.fecha, resultado: item.resultado, nueva: item.nueva === true }));
  const asignaturaId = typeof entrada.asignaturaId === 'string' && idsAsignaturas.has(entrada.asignaturaId) ? entrada.asignaturaId : null;
  const contexto = {
    asignaturas, preguntas, historialRepasos, materias, proyectos, crearMazoVinculo, asignaturaId,
    tema: typeof entrada.tema === 'string' && entrada.tema.length <= 80 ? entrada.tema : 'Violeta nocturno',
    estiloControles: ['clasico', 'plano', 'moderno'].includes(entrada.estiloControles) ? entrada.estiloControles : 'clasico',
    tipografia: ['lato', 'noto-sans', 'academica'].includes(entrada.tipografia) ? entrada.tipografia : 'lato',
    escalaTexto: Math.max(85, Math.min(125, Math.round(Number(entrada.escalaTexto) || 100))),
    reducirMovimiento: entrada.reducirMovimiento === true
  };
  if (Buffer.byteLength(JSON.stringify(contexto), 'utf8') > MAX_BYTES_ESTUDIO) throw new Error(tr('El estado de Estudio activo supera el límite de 50 MB.'));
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
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error(tr('La acción de Estudio activo no es válida.'));
  const idTarjeta = entrada.preguntaId === undefined ? undefined : identificador(entrada.preguntaId, 'El identificador de tarjeta');
  if (entrada.tipo === 'crear-mazo') {
    const mazo = entrada.mazo;
    if (!mazo || typeof mazo !== 'object' || Array.isArray(mazo)) throw new Error(tr('Los datos del mazo no son válidos.'));
    const vinculoTipo = ['asignatura', 'proyecto'].includes(mazo.vinculoTipo) ? mazo.vinculoTipo : null;
    const vinculoId = vinculoTipo ? identificador(mazo.vinculoId, 'El vínculo del mazo') : null;
    return { tipo: 'crear-mazo', mazo: { id: identificador(mazo.id, 'El identificador del mazo'), nombre: texto(mazo.nombre, 200, 'El nombre del mazo'), vinculoTipo, vinculoId, creadoEn: Number.isFinite(mazo.creadoEn) ? mazo.creadoEn : Date.now() } };
  }
  if (entrada.tipo === 'crear' || entrada.tipo === 'editar') {
    const valores = entrada.valores;
    if (!valores || typeof valores !== 'object' || Array.isArray(valores)) throw new Error(tr('Los datos de tarjeta no son válidos.'));
    const mazoId = identificador(valores.mazoId || valores.asignaturaId, 'El identificador del mazo');
    if (valores.mazoId && valores.asignaturaId && valores.mazoId !== valores.asignaturaId) throw new Error(tr('La tarjeta contiene identificadores de mazo incompatibles.'));
    return {
      tipo: entrada.tipo,
      ...(idTarjeta ? { preguntaId: idTarjeta } : {}),
      mazoId,
      asignaturaId: mazoId,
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
    if (!Array.isArray(entrada.operaciones) || !entrada.operaciones.length || entrada.operaciones.length > MAX_PREGUNTAS_ESTUDIO) throw new Error(tr('El lote de tarjetas no es válido.'));
    const mazoId = identificador(entrada.mazoId || entrada.asignaturaId, 'El identificador del mazo');
    if (entrada.mazoId && entrada.asignaturaId && entrada.mazoId !== entrada.asignaturaId) throw new Error(tr('La importación contiene identificadores de mazo incompatibles.'));
    const operaciones = entrada.operaciones.map(item => {
      if (!item || typeof item !== 'object' || Array.isArray(item) || !['crear', 'actualizar'].includes(item.tipo)) throw new Error(tr('Una operación de importación no es válida.'));
      return {
        tipo: item.tipo,
        ...(item.tipo === 'actualizar' ? { preguntaId: identificador(item.preguntaId, 'El identificador de tarjeta') } : {}),
        mazoId,
        asignaturaId: mazoId,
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
    return { tipo: 'importar', mazoId, asignaturaId: mazoId, operaciones };
  }
  if (entrada.tipo === 'calificar') {
    if (!['otra_vez', 'dificil', 'bien', 'facil'].includes(entrada.resultado)) throw new Error(tr('La calificación de tarjeta no es válida.'));
    return { tipo: entrada.tipo, preguntaId: identificador(idTarjeta, 'El identificador de tarjeta'), resultado: entrada.resultado };
  }
  if (entrada.tipo === 'posponer') return { tipo: entrada.tipo, preguntaId: identificador(idTarjeta, 'El identificador de tarjeta') };
  if (entrada.tipo === 'deshacer') return { tipo: entrada.tipo, preguntaId: identificador(idTarjeta, 'El identificador de tarjeta') };
  if (entrada.tipo === 'eliminar') return { tipo: entrada.tipo, preguntaId: identificador(idTarjeta, 'El identificador de tarjeta') };
  throw new Error(tr('La acción de Estudio activo no está permitida.'));
}

module.exports = { normalizarContextoEstudio, combinarContextoEstudio, normalizarAccionEstudio };
