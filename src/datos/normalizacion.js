import { fechaKey, fechaValida, pad, id, PALETAS, inicial } from './constantes';
import { acumularSegundosPorFecha } from './estadisticas';
import { TIPOGRAFIAS, ESTILOS_CONTROLES } from './presentacion';
import { normalizarHistorialRepasos, normalizarPreguntasEstudio } from './repasoEstudio';
import { normalizarListaEventosCalendario } from './eventosCalendario';

const crearDiasDelAnio = (anio, registros) => {
  const porFecha = acumularSegundosPorFecha(registros);
  const dias = [];
  for (let d = new Date(anio, 0, 1); d <= new Date(anio, 11, 31); d.setDate(d.getDate() + 1)) {
    const key = fechaKey(d);
    dias.push({ key, seconds: porFecha[key] || 0 });
  }
  return dias;
};

const crearDiasActividadDelAnio = (anio, registros, historialRepasos) => {
  const dias = crearDiasDelAnio(anio, registros);
  const porFechaRepasos = new Map();
  (Array.isArray(historialRepasos) ? historialRepasos : []).forEach(evento => {
    if (!fechaValida(evento?.fecha) || Number(evento.fecha.slice(0, 4)) !== Number(anio)) return;
    porFechaRepasos.set(evento.fecha, (porFechaRepasos.get(evento.fecha) || 0) + 1);
  });
  return dias.map(dia => ({ ...dia, reviews: porFechaRepasos.get(dia.key) || 0 }));
};

const crearDiasRepasosDelAnio = (anio, historialRepasos, asignaturaId = null) => {
  const porFecha = new Map();
  (Array.isArray(historialRepasos) ? historialRepasos : []).forEach(evento => {
    if (!fechaValida(evento?.fecha) || Number(evento.fecha.slice(0, 4)) !== Number(anio) || (asignaturaId && evento.asignaturaId !== asignaturaId)) return;
    porFecha.set(evento.fecha, (porFecha.get(evento.fecha) || 0) + 1);
  });
  const dias = [];
  for (let d = new Date(anio, 0, 1); d <= new Date(anio, 11, 31); d.setDate(d.getDate() + 1)) {
    const key = fechaKey(d);
    dias.push({ key, reviews: porFecha.get(key) || 0 });
  }
  return dias;
};

const formatearAcumulado = segundos => {
  if (segundos < 60) return `${segundos}s`;
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor(segundos % 3600 / 60);
  return horas ? `${horas}h ${pad(minutos)}m` : `${minutos}m`;
};

const normalizarFechaElemento = elemento => {
  const valor = elemento.fecha;
  if (fechaValida(valor)) return elemento;
  const fallback = fechaKey(new Date());
  if (valor === undefined || valor === null) return { ...elemento, fecha: fallback };
  return {
    ...elemento,
    fecha: fallback,
    fechaOriginalInvalida: elemento.fechaOriginalInvalida || (valor === '' ? '(vacía)' : String(valor))
  };
};

const normalizarEvaluacion = valor => {
  const evaluacion = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  const conFecha = normalizarFechaElemento(evaluacion);
  return {
    ...conFecha,
    id: typeof conFecha.id === 'string' && conFecha.id ? conFecha.id : id(),
    titulo: typeof conFecha.titulo === 'string' && conFecha.titulo.trim() ? conFecha.titulo.trim() : 'Evaluación',
    estudiar: typeof conFecha.estudiar === 'string' ? conFecha.estudiar : '',
    asignaturaId: typeof conFecha.asignaturaId === 'string' ? conFecha.asignaturaId : null,
    tipo: ['Parcial', 'Quiz', 'Entrega', 'Exposición', 'Otro'].includes(conFecha.tipo) ? conFecha.tipo : 'Otro',
    hecha: conFecha.hecha === true
  };
};

const normalizarNotaProyecto = nota => {
  const { contenido, ...metadatos } = nota;
  return {
    ...metadatos,
    id: nota.id || id(),
    titulo: typeof nota.titulo === 'string' ? nota.titulo : 'Nota',
    colorHoja: nota.colorHoja || 'blanco',
    bloqueId: typeof nota.bloqueId === 'string' ? nota.bloqueId : null,
    carpetaId: typeof nota.carpetaId === 'string' ? nota.carpetaId : null,
    referencias: Array.isArray(nota.referencias) ? nota.referencias.filter(referencia => referencia && ['bloque', 'sesion'].includes(referencia.tipo) && typeof referencia.id === 'string').map(referencia => ({ tipo: referencia.tipo, id: referencia.id })) : []
  };
};

// Normaliza cualquier estado guardado o importado: completa estructuras,
// repara identificadores y sanea el HTML de las notas antes de mostrarlo.
const normalizarDatos = guardado => {
  const fuente = guardado && typeof guardado === 'object' ? guardado : {};
  const semestres = (Array.isArray(fuente.semestres) ? fuente.semestres : []).map(semestre => ({
    ...semestre,
    id: semestre.id || id(),
    nombre: typeof semestre.nombre === 'string' && semestre.nombre ? semestre.nombre : 'Semestre',
    asignaturas: (Array.isArray(semestre.asignaturas) ? semestre.asignaturas : []).map(asignatura => typeof asignatura === 'string' ? {
      id: id(),
      nombre: asignatura
    } : {
      ...asignatura,
      id: asignatura.id || id(),
      nombre: typeof asignatura.nombre === 'string' && asignatura.nombre ? asignatura.nombre : 'Asignatura',
      completada: asignatura.completada === true,
      notas: Array.isArray(asignatura.notas) ? asignatura.notas.map(nota => {
        const { contenido, ...metadatos } = nota;
        return {
          ...metadatos,
          id: nota.id || id(),
          titulo: typeof nota.titulo === 'string' ? nota.titulo : 'Nota',
          carpetaId: typeof nota.carpetaId === 'string' ? nota.carpetaId : null
        };
      }) : typeof asignatura.apuntes === 'string' ? [{ id: `nota-anterior-${asignatura.id || 'sin-id'}`, titulo: 'Apuntes', carpetaId: null }] : undefined,
      apuntes: undefined,
      carpetas: Array.isArray(asignatura.carpetas) ? asignatura.carpetas.map(carpeta => ({
        ...carpeta,
        id: carpeta.id || id(),
        nombre: typeof carpeta.nombre === 'string' ? carpeta.nombre : 'Carpeta'
      })) : []
    })
  }));
  // Al iniciar, la sección universitaria abre el semestre más recientemente registrado.
  const semestreActivoId = semestres[semestres.length - 1]?.id || null;

  return {
    ...inicial,
    ...fuente,
    metaSemanalMinutos: Math.max(0, Math.min(10080, Math.round(Number(fuente.metaSemanalMinutos) || 0))),
    metaMateriasTotal: Math.max(0, Math.min(500, Math.round(Number(fuente.metaMateriasTotal) || 0))),
    preferenciasMetricas: {
      orden: [...new Set([...(Array.isArray(fuente.preferenciasMetricas?.orden) ? fuente.preferenciasMetricas.orden : []), ...inicial.preferenciasMetricas.orden])].filter(clave => inicial.preferenciasMetricas.orden.includes(clave)),
      visibles: Array.isArray(fuente.preferenciasMetricas?.visibles)
        ? inicial.preferenciasMetricas.orden.filter(clave => fuente.preferenciasMetricas.visibles.includes(clave))
        : inicial.preferenciasMetricas.visibles
    },
    tema: PALETAS[fuente.tema] ? fuente.tema : inicial.tema,
    tipografia: TIPOGRAFIAS.some(opcion => opcion.id === fuente.tipografia) ? fuente.tipografia : inicial.tipografia,
    escalaTexto: Math.max(85, Math.min(125, Math.round(Number(fuente.escalaTexto) || inicial.escalaTexto))),
    estiloControles: ESTILOS_CONTROLES.some(opcion => opcion.id === fuente.estiloControles) ? fuente.estiloControles : inicial.estiloControles,
    paginaInicial: ['inicio', 'calendario', 'universidad', 'proyectos'].includes(fuente.paginaInicial) ? fuente.paginaInicial : inicial.paginaInicial,
    tonoTemporizador: ['silencio', 'suave', 'campana', 'doble'].includes(fuente.tonoTemporizador) ? fuente.tonoTemporizador : inicial.tonoTemporizador,
    volumenTemporizador: Number.isFinite(Number(fuente.volumenTemporizador)) ? Math.max(0, Math.min(100, Math.round(Number(fuente.volumenTemporizador)))) : inicial.volumenTemporizador,
    playlistMusicaInicial: ['general', 'concentracion'].includes(fuente.playlistMusicaInicial) ? fuente.playlistMusicaInicial : inicial.playlistMusicaInicial,
    volumenMusicaInicial: Number.isFinite(Number(fuente.volumenMusicaInicial)) ? Math.max(0, Math.min(100, Math.round(Number(fuente.volumenMusicaInicial)))) : inicial.volumenMusicaInicial,
    repetirMusica: fuente.repetirMusica === true,
    aleatorioMusica: fuente.aleatorioMusica === true,
    pausarMusicaAlTerminarTemporizador: fuente.pausarMusicaAlTerminarTemporizador === true,
    mostrarAppAlVencerTemporizador: fuente.mostrarAppAlVencerTemporizador === true,
    reducirMovimiento: fuente.reducirMovimiento === true,
    distribucion: ['ahora', 'planificar', 'revision'].includes(fuente.distribucion)
      ? fuente.distribucion
      : fuente.distribucion === 'agenda' ? 'planificar' : inicial.distribucion,
    espacioTrabajo: ['ahora', 'planificar', 'revision'].includes(fuente.espacioTrabajo)
      ? fuente.espacioTrabajo
      : fuente.distribucion === 'agenda' ? 'planificar' : inicial.espacioTrabajo,
    notasReanudacion: fuente.notasReanudacion && typeof fuente.notasReanudacion === 'object' && !Array.isArray(fuente.notasReanudacion)
      ? fuente.notasReanudacion
      : {},
    proyectos: (Array.isArray(fuente.proyectos) ? fuente.proyectos : []).map(proyecto => ({
      ...proyecto,
      archivado: Boolean(proyecto.archivado),
      completado: proyecto.completado === true,
      completadoEn: proyecto.completado === true && Number.isFinite(Number(proyecto.completadoEn)) ? Number(proyecto.completadoEn) : null,
      carpetasNotas: Array.isArray(proyecto.carpetasNotas) ? proyecto.carpetasNotas.filter(Boolean).map(carpeta => ({ ...carpeta, id: carpeta.id || id(), nombre: typeof carpeta.nombre === 'string' ? carpeta.nombre : 'Carpeta', bloqueId: proyecto.bloques?.some(bloque => bloque.id === carpeta.bloqueId) ? carpeta.bloqueId : null })) : [],
      enlaces: Array.isArray(proyecto.enlaces) ? proyecto.enlaces.filter(enlace => enlace && typeof enlace.url === 'string' && /^https?:\/\//i.test(enlace.url)).map(enlace => ({ ...enlace, id: enlace.id || id(), titulo: typeof enlace.titulo === 'string' ? enlace.titulo : 'Enlace' })) : [],
      notas: Array.isArray(proyecto.notas) ? proyecto.notas.filter(Boolean).map(nota => {
        const normalizada = normalizarNotaProyecto(nota);
        const bloqueId = proyecto.bloques?.some(bloque => bloque.id === normalizada.bloqueId) ? normalizada.bloqueId : null;
        const carpetaId = proyecto.carpetasNotas?.some(carpeta => carpeta.id === normalizada.carpetaId && (carpeta.bloqueId || null) === bloqueId) ? normalizada.carpetaId : null;
        return { ...normalizada, bloqueId, carpetaId };
      }) : [],
      notasEliminadas: Array.isArray(proyecto.notasEliminadas) ? proyecto.notasEliminadas.filter(Boolean).map(nota => {
        const normalizada = normalizarNotaProyecto(nota);
        const bloqueId = proyecto.bloques?.some(bloque => bloque.id === normalizada.bloqueId) ? normalizada.bloqueId : null;
        const carpetaId = proyecto.carpetasNotas?.some(carpeta => carpeta.id === normalizada.carpetaId && (carpeta.bloqueId || null) === bloqueId) ? normalizada.carpetaId : null;
        return { ...normalizada, bloqueId, carpetaId, eliminadaEn: Number(nota.eliminadaEn) || Date.now() };
      }) : [],
      bloques: (Array.isArray(proyecto.bloques) ? proyecto.bloques : []).map(bloque => normalizarFechaElemento({
        ...bloque,
        id: typeof bloque.id === 'string' && bloque.id ? bloque.id : id(),
        dias: bloque.dias || 1,
        subtareas: Array.isArray(bloque.subtareas) ? bloque.subtareas : []
      }))
    })),
    tareas: (Array.isArray(fuente.tareas) ? fuente.tareas : []).map(normalizarFechaElemento),
    evaluaciones: (Array.isArray(fuente.evaluaciones) ? fuente.evaluaciones : []).map(normalizarEvaluacion),
    preguntasEstudio: normalizarPreguntasEstudio(fuente.preguntasEstudio),
    historialRepasosEstudio: normalizarHistorialRepasos(fuente.historialRepasosEstudio),
    registros: (Array.isArray(fuente.registros) ? fuente.registros : []).map(normalizarFechaElemento),
    eventosSemana: normalizarListaEventosCalendario(Array.isArray(fuente.eventosSemana) ? fuente.eventosSemana : []).map(normalizarFechaElemento),
    semestres,
    semestreActivoId
  };
};

export { crearDiasDelAnio, crearDiasActividadDelAnio, crearDiasRepasosDelAnio, formatearAcumulado, normalizarDatos };
