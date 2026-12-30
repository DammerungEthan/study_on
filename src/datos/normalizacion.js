import { tr } from '../i18n';
import { fechaKey, fechaValida, pad, id, PALETAS, inicial } from './constantes';
import { acumularSegundosPorFecha } from './estadisticas';
import { TIPOGRAFIAS, ESTILOS_CONTROLES } from './presentacion';
import { idMazoAsignatura, idMazoDeTarjeta, idMazoProyecto, normalizarHistorialRepasos, normalizarMazosEstudio, normalizarPreguntasEstudio } from './repasoEstudio';
import { normalizarListaEventosCalendario } from './eventosCalendario';
import { PAGINAS } from './navegacion';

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
    fechaOriginalInvalida: elemento.fechaOriginalInvalida || (valor === '' ? tr('(vacía)') : String(valor))
  };
};

const normalizarEvaluacion = valor => {
  const evaluacion = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  const conFecha = normalizarFechaElemento(evaluacion);
  return {
    ...conFecha,
    id: typeof conFecha.id === 'string' && conFecha.id ? conFecha.id : id(),
    titulo: typeof conFecha.titulo === 'string' && conFecha.titulo.trim() ? conFecha.titulo.trim() : tr('Evaluación'),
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
    titulo: typeof nota.titulo === 'string' ? nota.titulo : tr('Nota'),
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
    nombre: typeof semestre.nombre === 'string' && semestre.nombre ? semestre.nombre : tr('Semestre'),
    asignaturas: (Array.isArray(semestre.asignaturas) ? semestre.asignaturas : []).map(asignatura => typeof asignatura === 'string' ? {
      id: id(),
      nombre: asignatura
    } : {
      ...asignatura,
      id: asignatura.id || id(),
      nombre: typeof asignatura.nombre === 'string' && asignatura.nombre ? asignatura.nombre : tr('Asignatura'),
      completada: asignatura.completada === true,
      notas: Array.isArray(asignatura.notas) ? asignatura.notas.map(nota => {
        const { contenido, ...metadatos } = nota;
        return {
          ...metadatos,
          id: nota.id || id(),
          titulo: typeof nota.titulo === 'string' ? nota.titulo : tr('Nota'),
          carpetaId: typeof nota.carpetaId === 'string' ? nota.carpetaId : null
        };
      }) : typeof asignatura.apuntes === 'string' ? [{ id: `nota-anterior-${asignatura.id || 'sin-id'}`, titulo: tr('Apuntes'), carpetaId: null }] : undefined,
      notasEliminadas: Array.isArray(asignatura.notasEliminadas) ? asignatura.notasEliminadas.filter(Boolean).map(nota => {
        const { contenido, ...metadatos } = nota;
        return {
          ...metadatos,
          id: nota.id || id(),
          titulo: typeof nota.titulo === 'string' ? nota.titulo : tr('Nota'),
          carpetaId: typeof nota.carpetaId === 'string' ? nota.carpetaId : null,
          eliminadaEn: Number(nota.eliminadaEn) || Date.now()
        };
      }) : [],
      apuntes: undefined,
      carpetas: Array.isArray(asignatura.carpetas) ? asignatura.carpetas.map(carpeta => ({
        ...carpeta,
        id: carpeta.id || id(),
        nombre: typeof carpeta.nombre === 'string' ? carpeta.nombre : tr('Carpeta')
      })) : []
    })
  }));
  // Al iniciar, la sección universitaria abre el semestre más recientemente registrado.
  const semestreActivoId = semestres[semestres.length - 1]?.id || null;
  let preguntasEstudio = normalizarPreguntasEstudio(fuente.preguntasEstudio);
  let historialRepasosEstudio = normalizarHistorialRepasos(fuente.historialRepasosEstudio);
  const proyectosEstudio = (Array.isArray(fuente.proyectos) ? fuente.proyectos : []).filter(proyecto => typeof proyecto?.id === 'string' && proyecto.id);
  const asignaturasEstudio = semestres.flatMap(semestre => semestre.asignaturas || []).filter(asignatura => asignatura && typeof asignatura.id === 'string');
  const idsAsignaturas = new Set(asignaturasEstudio.map(asignatura => asignatura.id));
  const idsProyectos = new Set(proyectosEstudio.map(proyecto => proyecto.id));
  let mazosEstudio;
  if (Array.isArray(fuente.mazosEstudio)) {
    mazosEstudio = normalizarMazosEstudio(fuente.mazosEstudio).map(mazo => {
      const vinculoExiste = mazo.vinculoTipo === 'asignatura' ? idsAsignaturas.has(mazo.vinculoId) : mazo.vinculoTipo === 'proyecto' ? idsProyectos.has(mazo.vinculoId) : false;
      return mazo.vinculoTipo && !vinculoExiste ? { ...mazo, vinculoTipo: null, vinculoId: null } : mazo;
    });
  } else {
    // Migración: conserva los mazos antiguos con contenido, pero reúne los de bloques
    // bajo un único mazo vinculado al proyecto y no crea entradas vacías.
    const cambioMazo = new Map();
    mazosEstudio = [];
    asignaturasEstudio.forEach(asignatura => {
      if (!preguntasEstudio.some(pregunta => pregunta.asignaturaId === asignatura.id)) return;
      const nuevoId = idMazoAsignatura(asignatura.id);
      cambioMazo.set(asignatura.id, nuevoId);
      mazosEstudio.push({ id: nuevoId, nombre: asignatura.nombre, vinculoTipo: 'asignatura', vinculoId: asignatura.id });
    });
    const proyectosConTarjetas = new Map();
    preguntasEstudio.forEach(pregunta => {
      if (!pregunta.proyectoId || !idsProyectos.has(pregunta.proyectoId)) return;
      if (!proyectosConTarjetas.has(pregunta.proyectoId)) proyectosConTarjetas.set(pregunta.proyectoId, proyectosEstudio.find(proyecto => proyecto.id === pregunta.proyectoId));
    });
    proyectosConTarjetas.forEach((proyecto, proyectoId) => {
      const nuevoId = idMazoProyecto(proyectoId);
      const nombre = tr('{0} · Tarjetas', proyecto.nombre || tr('Proyecto')).slice(0, 200);
      mazosEstudio.push({ id: nuevoId, nombre, vinculoTipo: 'proyecto', vinculoId: proyectoId });
      preguntasEstudio = preguntasEstudio.map(pregunta => pregunta.proyectoId === proyectoId
        ? { ...pregunta, mazoId: nuevoId, asignaturaId: nuevoId, asignaturaNombre: nombre, contextoMazoId: nuevoId }
        : pregunta);
    });
    const idMazoProyectoPorId = new Map([...proyectosConTarjetas.keys()].map(proyectoId => [proyectoId, idMazoProyecto(proyectoId)]));
    historialRepasosEstudio = historialRepasosEstudio.map(evento => {
      const nuevoId = (evento.proyectoId && idMazoProyectoPorId.get(evento.proyectoId)) || cambioMazo.get(evento.asignaturaId);
      if (!nuevoId) return evento;
      const proyecto = evento.proyectoId && proyectosEstudio.find(item => item.id === evento.proyectoId);
      const asignatura = proyecto ? null : asignaturasEstudio.find(item => cambioMazo.get(item.id) === nuevoId);
      const nombre = proyecto ? tr('{0} · Tarjetas', proyecto.nombre || tr('Proyecto')) : asignatura?.nombre || evento.contextoNombre;
      return { ...evento, mazoId: nuevoId, asignaturaId: nuevoId, contextoMazoId: nuevoId, contextoNombre: nombre };
    });
    preguntasEstudio = preguntasEstudio.map(pregunta => {
      if (pregunta.proyectoId) return pregunta;
      const nuevoId = cambioMazo.get(pregunta.asignaturaId);
      if (!nuevoId) return pregunta;
      const asignatura = asignaturasEstudio.find(item => item.id === pregunta.asignaturaId);
      return { ...pregunta, mazoId: nuevoId, asignaturaId: nuevoId, asignaturaNombre: asignatura?.nombre || pregunta.asignaturaNombre, contextoMazoId: nuevoId };
    });
    mazosEstudio = normalizarMazosEstudio(mazosEstudio);
  }

  // Respaldos con lista de mazos parcial pueden coexistir con tarjetas todavía
  // asignadas al ID antiguo de materia/proyecto. Completa solo los mazos que
  // realmente tienen tarjetas y remapea también su historial.
  if (Array.isArray(fuente.mazosEstudio)) {
    const idsMazos = new Set(mazosEstudio.map(mazo => mazo.id));
    const remapeos = new Map();
    const asegurarMazo = (idAntiguo, tipo, vinculoId, nombre) => {
      if (!idAntiguo || idsMazos.has(idAntiguo)) return null;
      let mazo = mazosEstudio.find(item => item.vinculoTipo === tipo && item.vinculoId === vinculoId);
      if (mazo) return mazo.id;
      if (mazosEstudio.length >= 5000) return null;
      let nuevoId = tipo === 'proyecto' ? idMazoProyecto(vinculoId) : idMazoAsignatura(vinculoId);
      if (idsMazos.has(nuevoId)) nuevoId = `${nuevoId.slice(0, 146)}-${id()}`;
      mazo = { id: nuevoId, nombre: String(nombre || tr('Mazo')).slice(0, 200), vinculoTipo: tipo, vinculoId };
      mazosEstudio.push(mazo);
      idsMazos.add(nuevoId);
      return nuevoId;
    };
    preguntasEstudio.forEach(pregunta => {
      const idAnterior = idMazoDeTarjeta(pregunta);
      if (!idAnterior || idsMazos.has(idAnterior)) return;
      const materia = asignaturasEstudio.find(item => item.id === idAnterior);
      const proyecto = materia ? null : proyectosEstudio.find(item => item.id === pregunta.proyectoId || item.id === idAnterior);
      if (!materia && !proyecto) return;
      const tipo = materia ? 'asignatura' : 'proyecto';
      const vinculoId = materia?.id || proyecto.id;
      const nombre = materia?.nombre || tr('{0} · Tarjetas', proyecto.nombre || tr('Proyecto'));
      const nuevoId = asegurarMazo(idAnterior, tipo, vinculoId, nombre);
      if (nuevoId) remapeos.set(idAnterior, nuevoId);
    });
    if (remapeos.size) {
      preguntasEstudio = preguntasEstudio.map(pregunta => {
        const nuevoId = remapeos.get(idMazoDeTarjeta(pregunta));
        return nuevoId ? { ...pregunta, mazoId: nuevoId, asignaturaId: nuevoId, contextoMazoId: nuevoId } : pregunta;
      });
      historialRepasosEstudio = historialRepasosEstudio.map(evento => {
        const nuevoId = remapeos.get(idMazoDeTarjeta(evento));
        return nuevoId ? { ...evento, mazoId: nuevoId, asignaturaId: nuevoId, contextoMazoId: nuevoId } : evento;
      });
      mazosEstudio = normalizarMazosEstudio(mazosEstudio);
    }
  }
  // Persistimos el ID canónico tras cargar formatos anteriores, manteniendo el
  // alias hasta que todas las versiones que leen respaldos antiguos expiren.
  preguntasEstudio = preguntasEstudio.map(pregunta => ({ ...pregunta, mazoId: idMazoDeTarjeta(pregunta) }));
  historialRepasosEstudio = historialRepasosEstudio.map(evento => ({ ...evento, mazoId: idMazoDeTarjeta(evento) }));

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
    paginaInicial: PAGINAS.includes(fuente.paginaInicial) ? fuente.paginaInicial : inicial.paginaInicial,
    paisFestivos: /^(auto|no|[A-Z]{2})$/.test(fuente.paisFestivos) ? fuente.paisFestivos : inicial.paisFestivos,
    regionFestivos: /^[A-Za-z0-9-]{0,12}$/.test(fuente.regionFestivos ?? '') ? fuente.regionFestivos || '' : inicial.regionFestivos,
    tonoTemporizador: ['silencio', 'suave', 'campana', 'doble'].includes(fuente.tonoTemporizador) ? fuente.tonoTemporizador : inicial.tonoTemporizador,
    volumenTemporizador: Number.isFinite(Number(fuente.volumenTemporizador)) ? Math.max(0, Math.min(100, Math.round(Number(fuente.volumenTemporizador)))) : inicial.volumenTemporizador,
    playlistMusicaInicial: ['general', 'concentracion'].includes(fuente.playlistMusicaInicial) ? fuente.playlistMusicaInicial : inicial.playlistMusicaInicial,
    volumenMusicaInicial: Number.isFinite(Number(fuente.volumenMusicaInicial)) ? Math.max(0, Math.min(100, Math.round(Number(fuente.volumenMusicaInicial)))) : inicial.volumenMusicaInicial,
    repetirMusica: fuente.repetirMusica === true,
    aleatorioMusica: fuente.aleatorioMusica === true,
    pausarMusicaAlTerminarTemporizador: fuente.pausarMusicaAlTerminarTemporizador === true,
    mostrarAppAlVencerTemporizador: fuente.mostrarAppAlVencerTemporizador === true,
    reducirMovimiento: fuente.reducirMovimiento === true,
    tamanoHoja: fuente.tamanoHoja === 'a4' ? 'a4' : 'carta',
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
      carpetasNotas: Array.isArray(proyecto.carpetasNotas) ? proyecto.carpetasNotas.filter(Boolean).map(carpeta => ({ ...carpeta, id: carpeta.id || id(), nombre: typeof carpeta.nombre === 'string' ? carpeta.nombre : tr('Carpeta'), bloqueId: proyecto.bloques?.some(bloque => bloque.id === carpeta.bloqueId) ? carpeta.bloqueId : null })) : [],
      enlaces: Array.isArray(proyecto.enlaces) ? proyecto.enlaces.filter(enlace => enlace && typeof enlace.url === 'string' && /^https?:\/\//i.test(enlace.url)).map(enlace => ({ ...enlace, id: enlace.id || id(), titulo: typeof enlace.titulo === 'string' ? enlace.titulo : tr('Enlace') })) : [],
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
    semestreActivoId,
    mazosEstudio,
    preguntasEstudio,
    historialRepasosEstudio
  };
};

export { crearDiasDelAnio, crearDiasActividadDelAnio, crearDiasRepasosDelAnio, formatearAcumulado, normalizarDatos };
