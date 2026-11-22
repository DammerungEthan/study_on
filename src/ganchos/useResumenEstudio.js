import { useMemo } from 'react';
import { fechaKey, parseFecha } from '../datos/constantes';
import { lunesDeSemana } from '../datos/estadisticas';
export function useResumenEstudio(datos, fechaSeleccionada, temporizador, segundosEnCurso) {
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
  const hoyDate = parseFecha(hoy);
  const inicioSemana = lunesDeSemana(hoyDate);
  const finSemana = new Date(inicioSemana);
  finSemana.setDate(finSemana.getDate() + 6);
  const rangos = {
    anio: [fechaKey(new Date(hoyDate.getFullYear(), 0, 1)), fechaKey(new Date(hoyDate.getFullYear(), 11, 31))],
    mes: [fechaKey(new Date(hoyDate.getFullYear(), hoyDate.getMonth(), 1)), fechaKey(new Date(hoyDate.getFullYear(), hoyDate.getMonth() + 1, 0))],
    semana: [fechaKey(inicioSemana), fechaKey(finSemana)],
    dia: [hoy, hoy]
  };
  const segundosPorFecha = useMemo(() => registros.reduce((acumulado, registro) => {
    acumulado[registro.fecha] = (acumulado[registro.fecha] || 0) + (registro.segundos ?? (registro.minutos || 0) * 60);
    return acumulado;
  }, {}), [registros]);
  const tiemposAcumulados = useMemo(() => Object.fromEntries(Object.entries(rangos).map(([periodo, [desde, hasta]]) => {
    let segundos = 0;
    for (const [fechaRegistro, valor] of Object.entries(segundosPorFecha)) {
      if (fechaRegistro >= desde && fechaRegistro <= hasta) segundos += valor;
    }
    if (temporizador?.target?.fecha >= desde && temporizador?.target?.fecha <= hasta) {
      segundos += segundosEnCurso;
    }
    return [periodo, segundos];
  })), [segundosPorFecha, hoy, temporizador?.target?.fecha, segundosEnCurso]);
  const proyectoDelTemporizador = proyectos.find(proyecto => proyecto.id === temporizador?.target?.proyectoId);
  const bloqueActivo = proyectos.flatMap(proyecto => proyecto.bloques.map(bloque => ({
    proyecto,
    bloque
  }))).find(({
    bloque
  }) => {
    if (!bloque.fecha) return false;
    const fin = parseFecha(bloque.fecha);
    fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
    return bloque.fecha <= hoy && fechaKey(fin) >= hoy;
  });
  const proyectoActual = proyectoDelTemporizador || bloqueActivo?.proyecto || null;
  const proyectosSiguientes = proyectos.flatMap(proyecto => proyecto.bloques.map(bloque => ({
    proyecto,
    bloque
  }))).filter(item => item.bloque.fecha > hoy).sort((a, b) => a.bloque.fecha.localeCompare(b.bloque.fecha));
  const proyectoSiguiente = proyectosSiguientes[0]?.proyecto || null;
  const tareasSiguientes = (datos.tareas || []).filter(tarea => !tarea.hecha).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
  const tareaSiguiente = tareasSiguientes.find(tarea => (tarea.fecha || '') >= hoy) || tareasSiguientes[0] || null;
  const asignaturasOrdenadas = useMemo(() => {
    const tiempoPorAsignatura = Object.fromEntries(asignaturas.map(asignatura => [asignatura.id, 0]));
    const asignaturaDeRegistro = registro => registro.asignaturaId || proyectos.find(proyecto => proyecto.id === registro.proyectoId)?.asignaturaId || (datos.tareas || []).find(tarea => tarea.id === registro.tareaId)?.asignaturaId;
    for (const registro of registros) {
      const asignaturaId = asignaturaDeRegistro(registro);
      if (asignaturaId && asignaturaId in tiempoPorAsignatura) {
        tiempoPorAsignatura[asignaturaId] += registro.segundos ?? (registro.minutos || 0) * 60;
      }
    }
    const asignaturaEnCurso = temporizador?.target?.asignaturaId || proyectoDelTemporizador?.asignaturaId || (datos.tareas || []).find(tarea => tarea.id === temporizador?.target?.tareaId)?.asignaturaId;
    if (asignaturaEnCurso && asignaturaEnCurso in tiempoPorAsignatura) {
      tiempoPorAsignatura[asignaturaEnCurso] += segundosEnCurso;
    }
    return asignaturas.map(asignatura => ({
      ...asignatura,
      segundos: tiempoPorAsignatura[asignatura.id] || 0
    })).sort((a, b) => b.segundos - a.segundos);
  }, [asignaturas, datos.tareas, proyectos, registros, temporizador, proyectoDelTemporizador, segundosEnCurso]);
  return {
    proyectos,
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
    proyectoSiguiente,
    tareaSiguiente,
    asignaturasOrdenadas,
    asignaturaMasAtencion: asignaturasOrdenadas.at(-1) || null,
    asignaturaMenosAtencion: asignaturasOrdenadas[0] || null
  };
}
