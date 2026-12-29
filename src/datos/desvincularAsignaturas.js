const desvincularLista = (lista, ids) => (lista || []).map(item => ids.has(item.asignaturaId)
  ? { ...item, asignaturaId: null }
  : item);

export const resumirEliminacionAsignaturas = (datos, idsAsignaturas) => {
  const ids = idsAsignaturas instanceof Set ? idsAsignaturas : new Set(idsAsignaturas || []);
  const asignaturas = (datos?.semestres || []).flatMap(semestre => semestre.asignaturas || []).filter(item => ids.has(item.id));
  const notas = asignaturas.flatMap(asignatura => [...(asignatura.notas || []), ...(asignatura.notasEliminadas || [])]);
  return {
    asignaturas: asignaturas.length,
    notas: notas.length,
    proyectos: (datos?.proyectos || []).filter(item => ids.has(item.asignaturaId)).length,
    tareas: (datos?.tareas || []).filter(item => ids.has(item.asignaturaId)).length,
    evaluaciones: (datos?.evaluaciones || []).filter(item => ids.has(item.asignaturaId)).length,
    eventos: (datos?.eventosSemana || []).filter(item => ids.has(item.asignaturaId)).length,
    sesiones: (datos?.registros || []).filter(item => ids.has(item.asignaturaId)).length
  };
};

export const desvincularAsignaturas = (datos, idsAsignaturas, idsNotas = []) => {
  const ids = idsAsignaturas instanceof Set ? idsAsignaturas : new Set(idsAsignaturas || []);
  const notas = idsNotas instanceof Set ? idsNotas : new Set(idsNotas || []);
  return {
    ...datos,
    proyectos: desvincularLista(datos.proyectos, ids),
    tareas: desvincularLista(datos.tareas, ids),
    evaluaciones: desvincularLista(datos.evaluaciones, ids),
    eventosSemana: desvincularLista(datos.eventosSemana, ids),
    registros: desvincularLista(datos.registros, ids),
    preguntasEstudio: (datos.preguntasEstudio || []).map(pregunta => {
      if (!ids.has(pregunta.asignaturaId) && !notas.has(pregunta.notaId)) return pregunta;
      const actualizada = { ...pregunta };
      if (ids.has(pregunta.asignaturaId)) actualizada.asignaturaId = null;
      if (notas.has(pregunta.notaId)) actualizada.notaId = null;
      return actualizada;
    })
  };
};
