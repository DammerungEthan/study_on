import { fechaKey, fechaValida, id, parseFecha } from './constantes';
import { normalizarImagenesTarjeta, validarImagenesTarjeta } from './mediosTarjetas';

export const LIMITE_PREGUNTAS_ESTUDIO = 5000;
export const LIMITE_HISTORIAL_REPASOS = 100000;
export const RESULTADOS_REPASO = ['otra_vez', 'dificil', 'bien', 'facil'];
export const TIPOS_EJERCICIO = ['recordar', 'explicar', 'comparar', 'resolver', 'aplicar'];
export const LIMITE_TEXTO_PREGUNTA = 10000;
export const LIMITE_TEXTO_RESPUESTA = 20000;

const huellaIdentidadMazo = valor => {
  const texto = String(valor || '');
  let primero = 2166136261;
  let segundo = 5381;
  for (let indice = 0; indice < texto.length; indice += 1) {
    primero = Math.imul(primero ^ texto.charCodeAt(indice), 16777619);
    segundo = Math.imul(segundo, 33) ^ texto.charCodeAt(indice);
  }
  return `${(primero >>> 0).toString(36)}${(segundo >>> 0).toString(36)}`;
};
export const idMazoProyecto = (proyectoId, bloqueId = null) => `proyecto::${huellaIdentidadMazo(proyectoId)}::${bloqueId ? `bloque::${huellaIdentidadMazo(bloqueId)}` : 'general'}`;
export const crearMazosProyecto = proyectos => (Array.isArray(proyectos) ? proyectos : []).flatMap(proyecto => {
  if (!proyecto || typeof proyecto.id !== 'string' || !proyecto.id) return [];
  const crear = (bloqueId, sufijo) => ({
    id: idMazoProyecto(proyecto.id, bloqueId),
    nombre: `${proyecto.nombre || 'Proyecto'}${sufijo ? ` · ${sufijo}` : ' · General'}`.slice(0, 200),
    notas: [], tipoMazo: 'proyecto', proyectoId: proyecto.id, bloqueId: bloqueId || null,
    contextoMazoId: idMazoProyecto(proyecto.id, bloqueId), proyectoNombre: String(proyecto.nombre || 'Proyecto').slice(0, 200),
    proyectoArchivado: proyecto.archivado === true, proyectoCompletado: proyecto.completado === true
  });
  return [crear(null, ''), ...(proyecto.bloques || []).filter(bloque => bloque && typeof bloque.id === 'string').map(bloque => crear(bloque.id, bloque.titulo || bloque.fecha || 'Bloque'))];
});

export const moverTarjetasDeBloqueAlMazoGeneral = ({ preguntas = [], historial = [], proyectoId, bloqueId, proyectoNombre = 'Proyecto' }) => {
  const contextoMazoId = idMazoProyecto(proyectoId);
  const contextoNombre = `${proyectoNombre} · General`.slice(0, 200);
  return {
    preguntas: preguntas.map(item => item.proyectoId === proyectoId && item.bloqueId === bloqueId ? { ...item, asignaturaId: contextoMazoId, asignaturaNombre: contextoNombre, contextoMazoId, bloqueId: null } : item),
    historial: historial.map(item => item.proyectoId === proyectoId && item.bloqueId === bloqueId ? { ...item, asignaturaId: contextoMazoId, contextoNombre, contextoMazoId, bloqueId: null } : item)
  };
};

export const trasladarTarjetasDeBloqueAProyecto = ({ preguntas = [], historial = [], proyectoOrigenId, proyectoDestinoId, proyectoDestinoNombre = 'Proyecto', bloqueId, bloqueTitulo = 'Bloque' }) => {
  const contextoMazoId = idMazoProyecto(proyectoDestinoId, bloqueId);
  const contextoNombre = `${proyectoDestinoNombre} · ${bloqueTitulo}`.slice(0, 200);
  return {
    preguntas: preguntas.map(item => item.proyectoId === proyectoOrigenId && item.bloqueId === bloqueId ? { ...item, proyectoId: proyectoDestinoId, asignaturaId: contextoMazoId, contextoMazoId, asignaturaNombre: contextoNombre } : item),
    historial: historial.map(item => item.proyectoId === proyectoOrigenId && item.bloqueId === bloqueId ? { ...item, proyectoId: proyectoDestinoId, asignaturaId: contextoMazoId, contextoMazoId, contextoNombre } : item)
  };
};

export const desvincularTarjetasDeProyecto = ({ preguntas = [], historial = [], proyectoId, proyectoNombre = 'Proyecto' }) => {
  const contextoNombre = `Proyecto eliminado · ${proyectoNombre}`.slice(0, 200);
  return {
    preguntas: preguntas.map(item => item.proyectoId === proyectoId ? { ...item, asignaturaId: null, asignaturaNombre: contextoNombre, proyectoId: null, bloqueId: null, contextoMazoId: null, notaId: null, notaTitulo: '' } : item),
    historial: historial.map(item => item.proyectoId === proyectoId ? { ...item, asignaturaId: null, contextoNombre, proyectoId: null, bloqueId: null, contextoMazoId: null } : item)
  };
};

const normalizarOclusiones = lista => Array.isArray(lista) ? lista.slice(0, 100).filter(item => item && ['rect', 'ellipse', 'polygon', 'text'].includes(item.tipo)).map(item => ({
  tipo: item.tipo,
  top: Math.max(0, Math.min(1, Number(item.top) || 0)),
  left: Math.max(0, Math.min(1, Number(item.left) || 0)),
  width: Math.max(0, Math.min(1, Number(item.width) || 0)),
  height: Math.max(0, Math.min(1, Number(item.height) || 0)),
  rx: Math.max(0, Math.min(1, Number(item.rx) || 0)),
  ry: Math.max(0, Math.min(1, Number(item.ry) || 0)),
  angle: Math.max(-360, Math.min(360, Number(item.angle) || 0)),
  points: Array.isArray(item.points) ? item.points.slice(0, 200).filter(p => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))).map(p => ({ x: Math.max(0, Math.min(1, Number(p.x))), y: Math.max(0, Math.min(1, Number(p.y))) })) : [],
  texto: typeof item.texto === 'string' ? item.texto.slice(0, 300) : ''
})) : [];

export const normalizarPreguntasEstudio = lista => (Array.isArray(lista) ? lista : []).slice(0, LIMITE_PREGUNTAS_ESTUDIO).map((valor, indice) => {
  const item = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  const pregunta = typeof item.pregunta === 'string' ? item.pregunta.trim().slice(0, LIMITE_TEXTO_PREGUNTA) : '';
  const respuesta = typeof item.respuesta === 'string' ? item.respuesta.trim().slice(0, LIMITE_TEXTO_RESPUESTA) : '';
  const imagenesPregunta = normalizarImagenesTarjeta(item.imagenesPregunta);
  const imagenesRespuesta = normalizarImagenesTarjeta(item.imagenesRespuesta);
  const byteLength = texto => Math.floor((texto.slice(texto.indexOf(',') + 1).length * 3) / 4);
  const medios = [...imagenesPregunta, ...imagenesRespuesta].reduce((total, imagen) => total + byteLength(imagen), 0) <= 8 * 1024 * 1024
    ? { imagenesPregunta, imagenesRespuesta } : { imagenesPregunta: [], imagenesRespuesta: [] };
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `pregunta-${indice}-${id()}`,
    asignaturaId: typeof item.asignaturaId === 'string' && item.asignaturaId ? item.asignaturaId : null,
    asignaturaNombre: typeof item.asignaturaNombre === 'string' ? item.asignaturaNombre.slice(0, 200) : '',
    proyectoId: typeof item.proyectoId === 'string' && item.proyectoId ? item.proyectoId.slice(0, 160) : null,
    bloqueId: typeof item.bloqueId === 'string' && item.bloqueId ? item.bloqueId.slice(0, 160) : null,
    contextoMazoId: typeof item.contextoMazoId === 'string' && item.contextoMazoId ? item.contextoMazoId.slice(0, 220) : null,
    notaId: typeof item.notaId === 'string' && item.notaId ? item.notaId : null,
    notaTitulo: typeof item.notaTitulo === 'string' ? item.notaTitulo.slice(0, 200) : '',
    tema: typeof item.tema === 'string' ? item.tema.trim().slice(0, 200) : '',
    pista: typeof item.pista === 'string' ? item.pista.trim().slice(0, 1000) : '',
    tipoEjercicio: TIPOS_EJERCICIO.includes(item.tipoEjercicio) ? item.tipoEjercicio : 'recordar',
    pregunta,
    respuesta,
    ...medios,
    oclusionesPregunta: normalizarOclusiones(item.oclusionesPregunta),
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
    && (typeof item.asignaturaId === 'string' && item.asignaturaId.length > 0 && item.asignaturaId.length <= 160 || typeof item.contextoNombre === 'string' && item.contextoNombre.length > 0)
    && fechaValida(item.fecha) && RESULTADOS_REPASO.includes(item.resultado))
  .map(item => ({ id: item.id, preguntaId: item.preguntaId, asignaturaId: typeof item.asignaturaId === 'string' ? item.asignaturaId : null, proyectoId: typeof item.proyectoId === 'string' ? item.proyectoId : null, bloqueId: typeof item.bloqueId === 'string' ? item.bloqueId : null, contextoMazoId: typeof item.contextoMazoId === 'string' ? item.contextoMazoId : null, contextoNombre: typeof item.contextoNombre === 'string' ? item.contextoNombre.slice(0, 200) : '', fecha: item.fecha, resultado: item.resultado }));

export const crearEventoRepaso = (pregunta, resultado, fecha = fechaKey(new Date())) => {
  if (!pregunta || typeof pregunta.id !== 'string' || typeof pregunta.asignaturaId !== 'string' || !pregunta.asignaturaId) {
    throw new Error('Solo se registra el repaso de una tarjeta vinculada a una asignatura.');
  }
  if (!RESULTADOS_REPASO.includes(resultado) || !fechaValida(fecha)) throw new Error('El evento de repaso no es válido.');
  return { id: id(), preguntaId: pregunta.id, asignaturaId: pregunta.asignaturaId, proyectoId: pregunta.proyectoId || null, bloqueId: pregunta.bloqueId || null, contextoMazoId: pregunta.contextoMazoId || null, contextoNombre: pregunta.asignaturaNombre || '', fecha, resultado };
};

export const resumirActividadRepasos = (historial, asignaturaId, anio = new Date().getFullYear()) => {
  const prefijoAnio = `${Number(anio)}-`;
  const eventos = normalizarHistorialRepasos(historial).filter(item => item.fecha.startsWith(prefijoAnio) && (!asignaturaId || item.asignaturaId === asignaturaId));
  const fechas = [...new Set(eventos.map(item => item.fecha))].sort();
  let mejorRacha = 0;
  let racha = 0;
  let anterior = null;
  for (const fecha of fechas) {
    const actual = parseFecha(fecha);
    const diferencia = anterior ? Math.round((actual - anterior) / 86400000) : 0;
    racha = diferencia === 1 ? racha + 1 : 1;
    mejorRacha = Math.max(mejorRacha, racha);
    anterior = actual;
  }
  return { eventos, diasActivos: fechas.length, mejorRacha };
};

export const crearPreguntaEstudio = ({ asignatura, nota, tema, pista, tipoEjercicio, pregunta, respuesta, imagenesPregunta, imagenesRespuesta, oclusionesPregunta }, hoy = fechaKey(new Date())) => {
  const textoPregunta = String(pregunta || '').trim();
  const textoRespuesta = String(respuesta || '').trim();
  if (!textoPregunta || !textoRespuesta) throw new Error('Escribe una pregunta y su respuesta antes de guardar.');
  if (textoPregunta.length > LIMITE_TEXTO_PREGUNTA || textoRespuesta.length > LIMITE_TEXTO_RESPUESTA) throw new Error('El texto supera el límite permitido.');
  if (String(pista || '').trim().length > 1000) throw new Error('La pista supera el límite de 1.000 caracteres.');
  if (tipoEjercicio !== undefined && !TIPOS_EJERCICIO.includes(tipoEjercicio)) throw new Error('El tipo de ejercicio no es válido.');
  const medios = validarImagenesTarjeta(imagenesPregunta || [], imagenesRespuesta || []);
  if (!asignatura || typeof asignatura.id !== 'string' || !asignatura.id.trim()) throw new Error('Selecciona una asignatura para guardar la pregunta.');
  if (nota && (!Array.isArray(asignatura.notas) || !asignatura.notas.some(item => item?.id === nota.id))) throw new Error('La nota debe pertenecer a la asignatura seleccionada.');
  return normalizarPreguntasEstudio([{
    id: id(), asignaturaId: asignatura?.id || null, asignaturaNombre: asignatura?.nombre || '',
    proyectoId: asignatura.tipoMazo === 'proyecto' ? asignatura.proyectoId : null,
    bloqueId: asignatura.tipoMazo === 'proyecto' ? asignatura.bloqueId : null,
    contextoMazoId: asignatura.tipoMazo === 'proyecto' ? asignatura.contextoMazoId || asignatura.id : asignatura?.id || null,
    notaId: nota?.id || null, notaTitulo: nota?.titulo || '', tema, pregunta: textoPregunta,
    respuesta: textoRespuesta, pista: String(pista || '').trim(), tipoEjercicio: tipoEjercicio || 'recordar',
    ...medios, oclusionesPregunta: normalizarOclusiones(oclusionesPregunta), creadaEn: Date.now(), proximaRevision: hoy
  }])[0];
};

export const actualizarPreguntaEstudio = (actual, valores) => {
  if (!actual || typeof actual.id !== 'string') throw new Error('No se encontró la pregunta que quieres editar.');
  const editada = crearPreguntaEstudio(valores, actual.proximaRevision);
  return {
    ...actual,
    asignaturaId: editada.asignaturaId,
    asignaturaNombre: editada.asignaturaNombre,
    proyectoId: editada.proyectoId,
    bloqueId: editada.bloqueId,
    contextoMazoId: editada.contextoMazoId,
    notaId: editada.notaId,
    notaTitulo: editada.notaTitulo,
    tema: editada.tema,
    pista: editada.pista,
    tipoEjercicio: editada.tipoEjercicio,
    pregunta: editada.pregunta,
    respuesta: editada.respuesta,
    imagenesPregunta: editada.imagenesPregunta,
    imagenesRespuesta: editada.imagenesRespuesta,
    oclusionesPregunta: editada.oclusionesPregunta.length ? editada.oclusionesPregunta : actual.oclusionesPregunta || []
  };
};

export const obtenerPreguntasVencidas = (preguntas, hoy = fechaKey(new Date())) => normalizarPreguntasEstudio(preguntas)
  .filter(item => item.asignaturaId && item.pregunta && item.respuesta && item.intentos > 0 && item.proximaRevision <= hoy)
  .sort((a, b) => a.proximaRevision.localeCompare(b.proximaRevision) || a.creadaEn - b.creadaEn);

export const resumirMazoEstudio = (preguntas, asignaturaId, hoy = fechaKey(new Date())) => {
  const tarjetas = normalizarPreguntasEstudio(preguntas).filter(item => item.asignaturaId === asignaturaId);
  const vencidas = obtenerPreguntasVencidas(tarjetas, hoy);
  return {
    total: tarjetas.length,
    nuevas: tarjetas.filter(item => item.intentos === 0).length,
    vencidas,
    programadas: tarjetas.filter(item => item.intentos > 0 && item.proximaRevision > hoy).length
  };
};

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
