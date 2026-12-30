import { tr } from '../i18n';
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
export const idMazoAsignatura = asignaturaId => `asignatura::${huellaIdentidadMazo(asignaturaId)}`;
// `mazoId` es la identidad canónica de una tarjeta. `asignaturaId` se mantiene
// como alias de lectura/escritura para respaldos y versiones anteriores.
export const idMazoDeTarjeta = item => typeof item?.mazoId === 'string' && item.mazoId
  ? item.mazoId.slice(0, 160)
  : typeof item?.asignaturaId === 'string' && item.asignaturaId ? item.asignaturaId.slice(0, 160)
    : typeof item?.contextoMazoId === 'string' && item.contextoMazoId ? item.contextoMazoId.slice(0, 160) : null;
export const normalizarMazosEstudio = lista => {
  const ids = new Set();
  return (Array.isArray(lista) ? lista : []).slice(0, 5000).map(item => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const mazoId = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 160) : '';
  const nombre = typeof item.nombre === 'string' ? item.nombre.trim().slice(0, 200) : '';
  const vinculoTipo = ['asignatura', 'proyecto'].includes(item.vinculoTipo) ? item.vinculoTipo : null;
  const vinculoId = vinculoTipo && typeof item.vinculoId === 'string' && item.vinculoId.trim() ? item.vinculoId.trim().slice(0, 160) : null;
  if (!mazoId || ids.has(mazoId) || !nombre || (vinculoTipo && !vinculoId)) return null;
  ids.add(mazoId);
  return { id: mazoId, nombre, vinculoTipo: vinculoId ? vinculoTipo : null, vinculoId, creadoEn: Number.isFinite(item.creadoEn) ? item.creadoEn : Date.now() };
  }).filter(Boolean);
};
export const crearMazosProyecto = proyectos => (Array.isArray(proyectos) ? proyectos : []).flatMap(proyecto => {
  if (!proyecto || typeof proyecto.id !== 'string' || !proyecto.id) return [];
  const crear = (bloqueId, sufijo) => ({
    id: idMazoProyecto(proyecto.id, bloqueId),
    nombre: `${proyecto.nombre || tr('Proyecto')}${sufijo ? ` · ${sufijo}` : tr(' · General')}`.slice(0, 200),
    notas: [], tipoMazo: 'proyecto', proyectoId: proyecto.id, bloqueId: bloqueId || null,
    contextoMazoId: idMazoProyecto(proyecto.id, bloqueId), proyectoNombre: String(proyecto.nombre || tr('Proyecto')).slice(0, 200),
    proyectoArchivado: proyecto.archivado === true, proyectoCompletado: proyecto.completado === true
  });
  return [crear(null, ''), ...(proyecto.bloques || []).filter(bloque => bloque && typeof bloque.id === 'string').map(bloque => crear(bloque.id, bloque.titulo || bloque.fecha || tr('Bloque')))];
});

export const moverTarjetasDeBloqueAlMazoGeneral = ({ preguntas = [], historial = [], proyectoId, bloqueId, proyectoNombre = tr('Proyecto') }) => {
  const contextoMazoId = idMazoProyecto(proyectoId);
  const contextoNombre = tr('{0} · General', proyectoNombre).slice(0, 200);
  return {
    preguntas: preguntas.map(item => item.proyectoId === proyectoId && item.bloqueId === bloqueId ? { ...item, mazoId: contextoMazoId, asignaturaId: contextoMazoId, asignaturaNombre: contextoNombre, contextoMazoId, bloqueId: null } : item),
    historial: historial.map(item => item.proyectoId === proyectoId && item.bloqueId === bloqueId ? { ...item, mazoId: contextoMazoId, asignaturaId: contextoMazoId, contextoNombre, contextoMazoId, bloqueId: null } : item)
  };
};

export const trasladarTarjetasDeBloqueAProyecto = ({ preguntas = [], historial = [], proyectoOrigenId, proyectoDestinoId, proyectoDestinoNombre = tr('Proyecto'), bloqueId, bloqueTitulo = tr('Bloque') }) => {
  const contextoMazoId = idMazoProyecto(proyectoDestinoId, bloqueId);
  const contextoNombre = `${proyectoDestinoNombre} · ${bloqueTitulo}`.slice(0, 200);
  return {
    preguntas: preguntas.map(item => item.proyectoId === proyectoOrigenId && item.bloqueId === bloqueId ? { ...item, proyectoId: proyectoDestinoId, mazoId: contextoMazoId, asignaturaId: contextoMazoId, contextoMazoId, asignaturaNombre: contextoNombre } : item),
    historial: historial.map(item => item.proyectoId === proyectoOrigenId && item.bloqueId === bloqueId ? { ...item, proyectoId: proyectoDestinoId, mazoId: contextoMazoId, asignaturaId: contextoMazoId, contextoMazoId, contextoNombre } : item)
  };
};

export const desvincularTarjetasDeProyecto = ({ preguntas = [], historial = [], proyectoId, proyectoNombre = tr('Proyecto') }) => {
  const contextoNombre = tr('Proyecto anterior · {0}', proyectoNombre).slice(0, 200);
  return {
    preguntas: preguntas.map(item => item.proyectoId === proyectoId ? { ...item, asignaturaNombre: item.asignaturaNombre || contextoNombre, proyectoId: null, bloqueId: null, contextoMazoId: item.asignaturaId || item.contextoMazoId || null } : item),
    historial: historial.map(item => item.proyectoId === proyectoId ? { ...item, contextoNombre: item.contextoNombre || contextoNombre, proyectoId: null, bloqueId: null, contextoMazoId: item.asignaturaId || item.contextoMazoId || null } : item)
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

// Validar una tarjeta es caro (fechas, imágenes) y las colas la piden muchas
// veces. El estado nunca se modifica en su sitio, así que se recuerda por objeto.
const tarjetasNormalizadas = new WeakMap();
export const normalizarPreguntasEstudio = lista => (Array.isArray(lista) ? lista : []).slice(0, LIMITE_PREGUNTAS_ESTUDIO).map((valor, indice) => {
  const previa = tarjetasNormalizadas.get(valor);
  if (previa) return previa;
  const item = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  const pregunta = typeof item.pregunta === 'string' ? item.pregunta.trim().slice(0, LIMITE_TEXTO_PREGUNTA) : '';
  const respuesta = typeof item.respuesta === 'string' ? item.respuesta.trim().slice(0, LIMITE_TEXTO_RESPUESTA) : '';
  const imagenesPregunta = normalizarImagenesTarjeta(item.imagenesPregunta);
  const imagenesRespuesta = normalizarImagenesTarjeta(item.imagenesRespuesta);
  const byteLength = texto => Math.floor((texto.slice(texto.indexOf(',') + 1).length * 3) / 4);
  const medios = [...imagenesPregunta, ...imagenesRespuesta].reduce((total, imagen) => total + byteLength(imagen), 0) <= 8 * 1024 * 1024
    ? { imagenesPregunta, imagenesRespuesta } : { imagenesPregunta: [], imagenesRespuesta: [] };
  const normalizada = {
    id: typeof item.id === 'string' && item.id ? item.id : `pregunta-${indice}-${id()}`,
    mazoId: idMazoDeTarjeta(item),
    asignaturaId: idMazoDeTarjeta(item),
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
    ultimoResultado: ['otra_vez', 'dificil', 'bien', 'facil'].includes(item.ultimoResultado) ? item.ultimoResultado : null,
    aprendizajeHasta: Number.isFinite(item.aprendizajeHasta) && item.aprendizajeHasta > 0 ? item.aprendizajeHasta : null
  };
  if (item === valor) tarjetasNormalizadas.set(valor, normalizada);
  return normalizada;
});

export const obtenerPreguntasNuevas = (preguntas, hoy = fechaKey(new Date())) => (Array.isArray(preguntas) ? preguntas : [])
  .filter(item => item && Number(item.intentos) === 0 && !(item.proximaRevision > hoy)
    && typeof item.pregunta === 'string' && item.pregunta.trim()
    && typeof item.respuesta === 'string' && item.respuesta.trim())
  .sort((a, b) => (Number(a.creadaEn) || 0) - (Number(b.creadaEn) || 0));


export const normalizarHistorialRepasos = lista => (Array.isArray(lista) ? lista : [])
  .slice(-LIMITE_HISTORIAL_REPASOS)
  .filter(item => item && typeof item === 'object' && !Array.isArray(item)
    && typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100
    && typeof item.preguntaId === 'string' && item.preguntaId.length > 0 && item.preguntaId.length <= 160
    && (typeof idMazoDeTarjeta(item) === 'string' && idMazoDeTarjeta(item).length > 0 && idMazoDeTarjeta(item).length <= 160 || typeof item.contextoNombre === 'string' && item.contextoNombre.length > 0)
    && fechaValida(item.fecha) && RESULTADOS_REPASO.includes(item.resultado))
  .map(item => ({ id: item.id, preguntaId: item.preguntaId, mazoId: idMazoDeTarjeta(item), asignaturaId: idMazoDeTarjeta(item), proyectoId: typeof item.proyectoId === 'string' ? item.proyectoId : null, bloqueId: typeof item.bloqueId === 'string' ? item.bloqueId : null, contextoMazoId: typeof item.contextoMazoId === 'string' ? item.contextoMazoId : null, contextoNombre: typeof item.contextoNombre === 'string' ? item.contextoNombre.slice(0, 200) : '', fecha: item.fecha, resultado: item.resultado, nueva: item.nueva === true }));

// Aparta la tarjeta hasta mañana. No cuenta como intento ni entra en el historial.
export const posponerPregunta = (pregunta, hoy = fechaKey(new Date())) => {
  const manana = parseFecha(hoy);
  manana.setDate(manana.getDate() + 1);
  const { aprendizajeHasta, ...resto } = pregunta;
  return { ...resto, proximaRevision: fechaKey(manana) };
};

export const crearEventoRepaso = (pregunta, resultado, fecha = fechaKey(new Date())) => {
  const mazoId = idMazoDeTarjeta(pregunta);
  if (!pregunta || typeof pregunta.id !== 'string' || typeof mazoId !== 'string' || !mazoId) {
    throw new Error(tr('Solo se registra el repaso de una tarjeta vinculada a un mazo.'));
  }
  if (!RESULTADOS_REPASO.includes(resultado) || !fechaValida(fecha)) throw new Error(tr('El evento de repaso no es válido.'));
  return { id: id(), preguntaId: pregunta.id, mazoId, asignaturaId: mazoId, proyectoId: pregunta.proyectoId || null, bloqueId: pregunta.bloqueId || null, contextoMazoId: pregunta.contextoMazoId || null, contextoNombre: pregunta.asignaturaNombre || '', fecha, resultado, nueva: Number(pregunta.intentos) === 0 };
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
  if (!textoPregunta || !textoRespuesta) throw new Error(tr('Escribe una pregunta y su respuesta antes de guardar.'));
  if (textoPregunta.length > LIMITE_TEXTO_PREGUNTA || textoRespuesta.length > LIMITE_TEXTO_RESPUESTA) throw new Error(tr('El texto supera el límite permitido.'));
  if (String(pista || '').trim().length > 1000) throw new Error(tr('La pista supera el límite de 1.000 caracteres.'));
  if (tipoEjercicio !== undefined && !TIPOS_EJERCICIO.includes(tipoEjercicio)) throw new Error(tr('El tipo de ejercicio no es válido.'));
  const medios = validarImagenesTarjeta(imagenesPregunta || [], imagenesRespuesta || []);
  if (!asignatura || typeof asignatura.id !== 'string' || !asignatura.id.trim()) throw new Error(tr('Selecciona una asignatura para guardar la pregunta.'));
  if (nota && (!Array.isArray(asignatura.notas) || !asignatura.notas.some(item => item?.id === nota.id))) throw new Error(tr('La nota debe pertenecer a la asignatura seleccionada.'));
  return normalizarPreguntasEstudio([{
    id: id(), asignaturaId: asignatura?.id || null, asignaturaNombre: asignatura?.nombre || '',
    proyectoId: asignatura.tipoMazo === 'proyecto' ? asignatura.proyectoId : asignatura.vinculoTipo === 'proyecto' ? asignatura.vinculoId : null,
    bloqueId: asignatura.tipoMazo === 'proyecto' ? asignatura.bloqueId : null,
    contextoMazoId: asignatura.tipoMazo === 'proyecto' ? asignatura.contextoMazoId || asignatura.id : asignatura?.id || null,
    notaId: nota?.id || null, notaTitulo: nota?.titulo || '', tema, pregunta: textoPregunta,
    respuesta: textoRespuesta, pista: String(pista || '').trim(), tipoEjercicio: tipoEjercicio || 'recordar',
    ...medios, oclusionesPregunta: normalizarOclusiones(oclusionesPregunta), creadaEn: Date.now(), proximaRevision: hoy
  }])[0];
};

export const actualizarPreguntaEstudio = (actual, valores) => {
  if (!actual || typeof actual.id !== 'string') throw new Error(tr('No se encontró la pregunta que quieres editar.'));
  const editada = crearPreguntaEstudio(valores, actual.proximaRevision);
  return {
    ...actual,
    mazoId: editada.mazoId,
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
  .filter(item => item.asignaturaId && item.pregunta && item.respuesta && item.intentos > 0 && !item.aprendizajeHasta && item.proximaRevision <= hoy)
  .sort((a, b) => a.proximaRevision.localeCompare(b.proximaRevision) || a.creadaEn - b.creadaEn);

export const obtenerPreguntasAprender = preguntas => normalizarPreguntasEstudio(preguntas)
  // Sin filtrar por día: una tarjeta en aprendizaje queda fuera de las demás
  // colas, así que debe seguir aquí hasta que se vuelva a calificar.
  .filter(item => item.asignaturaId && item.pregunta && item.respuesta && item.aprendizajeHasta)
  .sort((a, b) => a.aprendizajeHasta - b.aprendizajeHasta || a.creadaEn - b.creadaEn);

export const obtenerPreguntasAprenderDisponibles = (preguntas, ahora = Date.now()) => obtenerPreguntasAprender(preguntas).filter(item => item.aprendizajeHasta <= ahora);

export const resumirMazoEstudio = (preguntas, asignaturaId, hoy = fechaKey(new Date())) => {
  const tarjetas = normalizarPreguntasEstudio(preguntas).filter(item => idMazoDeTarjeta(item) === asignaturaId);
  const vencidas = obtenerPreguntasVencidas(tarjetas, hoy);
  const aprender = obtenerPreguntasAprender(tarjetas);
  return {
    total: tarjetas.length,
    nuevas: obtenerPreguntasNuevas(tarjetas, hoy).length,
    vencidas,
    aprender,
    programadas: tarjetas.filter(item => item.intentos > 0 && !item.aprendizajeHasta && item.proximaRevision > hoy).length
  };
};

// Devuelve la tarjeta a como estaba antes de la última calificación y retira su
// evento. Si la tarjeta cambió desde entonces, no se toca nada.
export const deshacerCalificacion = (datos, ultima, preguntaId) => {
  const actual = (datos?.preguntasEstudio || []).find(item => item.id === preguntaId);
  if (!ultima || ultima.preguntaId !== preguntaId || !actual || JSON.stringify(actual) !== JSON.stringify(ultima.despues)) {
    throw new Error(tr('No hay una calificación que deshacer.'));
  }
  return {
    ...datos,
    historialRepasosEstudio: (datos.historialRepasosEstudio || []).filter(item => item.id !== ultima.eventoId),
    preguntasEstudio: datos.preguntasEstudio.map(item => item.id === preguntaId ? ultima.antes : item)
  };
};

export const calificarPregunta = (pregunta, resultado, hoy = fechaKey(new Date())) => {
  if (!RESULTADOS_REPASO.includes(resultado)) throw new Error(tr('La calificación no es válida.'));
  const actual = normalizarPreguntasEstudio([pregunta])[0];
  if (resultado === 'otra_vez') { const fechaAprendizaje = parseFecha(hoy); fechaAprendizaje.setDate(fechaAprendizaje.getDate() + 1); return { ...actual, aprendizajeHasta: Date.now() + 10 * 60 * 1000, proximaRevision: fechaKey(fechaAprendizaje), repeticiones: 0, intervaloDias: 0, intentos: actual.intentos + 1, errores: actual.errores + 1, ultimoResultado: resultado }; }
  const siguienteRepeticion = actual.repeticiones + 1;
  // Sin repeticiones (tarjeta nueva o recién fallada) no hay intervalo previo,
  // aunque un perfil antiguo conserve el de antes del fallo.
  const anterior = actual.repeticiones === 0 ? 0 : actual.intervaloDias;
  let intervalo = resultado === 'dificil' ? (anterior === 0 ? 1 : Math.max(anterior + 1, Math.round(anterior * 1.2)))
      : resultado === 'bien' ? (siguienteRepeticion === 1 ? 1 : siguienteRepeticion === 2 ? 3 : Math.round(anterior * 2.2))
        : (siguienteRepeticion === 1 ? 3 : siguienteRepeticion === 2 ? 6 : Math.round(anterior * 2.8));
  intervalo = Math.min(365, intervalo);
  const fecha = parseFecha(hoy);
  fecha.setDate(fecha.getDate() + intervalo);
  return {
    ...actual,
    proximaRevision: fechaKey(fecha), aprendizajeHasta: null,
    intervaloDias: intervalo,
    repeticiones: siguienteRepeticion,
    intentos: actual.intentos + 1,
    correctas: actual.correctas + 1,
    errores: actual.errores,
    ultimoResultado: resultado
  };
};
