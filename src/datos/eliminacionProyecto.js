export const desvincularRegistrosProyecto = (registros, proyecto) => {
  const bloques = proyecto?.bloques || [];
  const bloquesIds = new Set(bloques.map(bloque => bloque.id));
  const subtareasIds = new Set(bloques.flatMap(bloque => (bloque.subtareas || []).map(subtarea => subtarea.id)));
  let cantidad = 0;
  const actualizados = (registros || []).map(registro => {
    const proyectoVinculado = registro.proyectoId === proyecto?.id;
    const bloqueVinculado = bloquesIds.has(registro.bloqueId);
    const subtareaVinculada = subtareasIds.has(registro.subtareaId);
    if (!proyectoVinculado && !bloqueVinculado && !subtareaVinculada) return registro;
    cantidad += 1;
    const actualizado = { ...registro, proyectoId: null };
    if (proyectoVinculado || bloqueVinculado) actualizado.bloqueId = null;
    if (proyectoVinculado || bloqueVinculado || subtareaVinculada) actualizado.subtareaId = null;
    return actualizado;
  });
  return { registros: actualizados, cantidad };
};
