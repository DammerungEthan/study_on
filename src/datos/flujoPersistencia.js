// Vacía primero las notas pendientes y luego confirma estado y temporizador.
// Si la carga inicial no fue segura, no escribe un estado vacío encima de copias recuperables.
export async function guardarAntesDeCerrar({
  cargando,
  cargaSegura,
  limpiarTemporizadores,
  colaGuardado,
  contenidosPendientes,
  guardarContenido,
  guardarDatos,
  datos,
  temporizador,
  escribirTemporizador,
  borrarTemporizador,
  temporizadorBloqueado,
  desbloquearTemporizador,
  limpiarEspejo
}) {
  if (cargando || !cargaSegura) return { guardado: false, motivo: 'carga-insegura' };
  limpiarTemporizadores();
  await colaGuardado.catch(() => {});

  for (const [notaId, contenido] of Object.entries(contenidosPendientes)) {
    if (!await guardarContenido(notaId, contenido)) throw new Error(`No se pudo guardar la nota «${notaId}».`);
    if (contenidosPendientes[notaId] === contenido) delete contenidosPendientes[notaId];
  }

  const resultado = await guardarDatos(datos, { inmediato: true });
  if (!resultado?.ok) {
    const error = new Error('No se pudo guardar el estado local.');
    error.code = resultado?.errorCode || 'escritura';
    throw error;
  }

  if (temporizador) {
    if (!await escribirTemporizador(temporizador)) throw new Error('No se pudo guardar el temporizador.');
    desbloquearTemporizador();
  } else if (!temporizadorBloqueado()) {
    const borrado = await borrarTemporizador();
    if (borrado === false) throw new Error('No se pudo limpiar el temporizador guardado.');
  }
  limpiarEspejo();
  return { guardado: true };
}
