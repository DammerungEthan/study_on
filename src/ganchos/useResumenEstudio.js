import { useMemo } from 'react';
import { fechaKey, parseFecha } from '../datos/constantes';
import { lunesDeSemana } from '../datos/estadisticas';
export function useResumenEstudio(datos, fechaSeleccionada, temporizador) {
  const proyectos = useMemo(() => (datos.proyectos || []).map(proyecto => ({
    ...proyecto,
    bloques: proyecto.bloques || []
  })), [datos.proyectos]);
  const tareasDia = useMemo(() => (datos.tareas || []).filter(tarea => tarea.fecha === fechaSeleccionada), [datos.tareas, fechaSeleccionada]);
  const registros = datos.registros || [];
  const semestres = datos.semestres || [];
  const semestreActual = semestres.find(semestre => semestre.id === datos.semestreActivoId) || semestres[semestres.length - 1] || null;
  const asignaturas = semestreActual?.asignaturas || [];
  const hoy = fechaKey(new Date());
  const rangos = useMemo(() => {
    const hoyDate = parseFecha(hoy);
    const inicioSemana = lunesDeSemana(hoyDate);
    const finSemana = new Date(inicioSemana);
    finSemana.setDate(finSemana.getDate() + 6);
    return {
      anio: [fechaKey(new Date(hoyDate.getFullYear(), 0, 1)), fechaKey(new Date(hoyDate.getFullYear(), 11, 31))],
      mes: [fechaKey(new Date(hoyDate.getFullYear(), hoyDate.getMonth(), 1)), fechaKey(new Date(hoyDate.getFullYear(), hoyDate.getMonth() + 1, 0))],
      semana: [fechaKey(inicioSemana), fechaKey(finSemana)],
      dia: [hoy, hoy]
    };
  }, [hoy]);
  const segundosPorFecha = useMemo(() => registros.reduce((acumulado, registro) => {
    acumulado[registro.fecha] = (acumulado[registro.fecha] || 0) + (registro.segundos ?? (registro.minutos || 0) * 60);
    return acumulado;
  }, {}), [registros]);
  const tiemposAcumulados = useMemo(() => Object.fromEntries(Object.entries(rangos).map(([periodo, [desde, hasta]]) => {
    let segundos = 0;
    for (const [fechaRegistro, valor] of Object.entries(segundosPorFecha)) {
      if (fechaRegistro >= desde && fechaRegistro <= hasta) segundos += valor;
    }
    return [periodo, segundos];
  })), [segundosPorFecha, rangos]);
  const proyectosPorId = useMemo(() => new Map(proyectos.map(proyecto => [proyecto.id, proyecto])), [proyectos]);
  const tareasPorId = useMemo(() => new Map((datos.tareas || []).map(tarea => [tarea.id, tarea])), [datos.tareas]);
  const proyectoDelTemporizador = proyectosPorId.get(temporizador?.target?.proyectoId);
  const asignaturaEnCursoId = temporizador?.target?.asignaturaId
    || proyectoDelTemporizador?.asignaturaId
    || tareasPorId.get(temporizador?.target?.tareaId)?.asignaturaId;
  const bloqueActivo = useMemo(() => {
    for (const proyecto of proyectos) {
      for (const bloque of proyecto.bloques) {
        if (!bloque.fecha) continue;
        const fin = parseFecha(bloque.fecha);
        fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
        if (bloque.fecha <= hoy && fechaKey(fin) >= hoy) return { proyecto, bloque };
      }
    }
    return null;
  }, [proyectos, hoy]);
  const proyectoActual = proyectoDelTemporizador || bloqueActivo?.proyecto || null;
  const proyectoSiguiente = useMemo(() => {
    let siguiente = null;
    for (const proyecto of proyectos) {
      for (const bloque of proyecto.bloques) {
        if (bloque.fecha > hoy && (!siguiente || bloque.fecha.localeCompare(siguiente.bloque.fecha) < 0)) {
          siguiente = { proyecto, bloque };
        }
      }
    }
    return siguiente?.proyecto || null;
  }, [proyectos, hoy]);
  const tareaSiguiente = useMemo(() => {
    let primeraPendiente = null;
    let primeraFutura = null;
    for (const tarea of datos.tareas || []) {
      if (tarea.hecha) continue;
      const fechaTarea = tarea.fecha || '';
      if (!primeraPendiente || fechaTarea.localeCompare(primeraPendiente.fecha || '') < 0) primeraPendiente = tarea;
      if (fechaTarea >= hoy && (!primeraFutura || fechaTarea.localeCompare(primeraFutura.fecha || '') < 0)) primeraFutura = tarea;
    }
    return primeraFutura || primeraPendiente;
  }, [datos.tareas, hoy]);
  const asignaturasOrdenadas = useMemo(() => {
    const tiempoPorAsignatura = Object.fromEntries(asignaturas.map(asignatura => [asignatura.id, 0]));
    for (const registro of registros) {
      const asignaturaId = registro.asignaturaId || proyectosPorId.get(registro.proyectoId)?.asignaturaId || tareasPorId.get(registro.tareaId)?.asignaturaId;
      if (asignaturaId && asignaturaId in tiempoPorAsignatura) {
        tiempoPorAsignatura[asignaturaId] += registro.segundos ?? (registro.minutos || 0) * 60;
      }
    }
    return asignaturas.map(asignatura => ({
      ...asignatura,
      segundos: tiempoPorAsignatura[asignatura.id] || 0
    })).sort((a, b) => b.segundos - a.segundos);
  }, [asignaturas, proyectosPorId, registros, tareasPorId]);
  return {
    proyectos,
    proyectosPorId,
    tareasPorId,
    tareasDia,
    registros,
    semestres,
    semestreActual,
    asignaturas,
    hoy,
    segundosPorFecha,
    rangosEstudio: rangos,
    tiemposAcumulados,
    bloqueActivo,
    proyectoActual,
    asignaturaEnCursoId,
    proyectoSiguiente,
    tareaSiguiente,
    asignaturasOrdenadas,
    asignaturaMasAtencion: asignaturasOrdenadas.at(-1) || null,
    asignaturaMenosAtencion: asignaturasOrdenadas[0] || null
  };
}
