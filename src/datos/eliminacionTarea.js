export const eliminarTareaConVinculos = (datos, tareaId) => {
  const registros = datos.registros || [];
  const cantidadRegistros = registros.filter(item => item.tareaId === tareaId).length;
  return {
    cantidadRegistros,
    datos: {
      ...datos,
      tareas: (datos.tareas || []).filter(item => item.id !== tareaId),
      registros: registros.map(item => item.tareaId === tareaId ? { ...item, tareaId: null } : item)
    }
  };
};
