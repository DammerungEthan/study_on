import { tr } from '../i18n';
// Vacía primero las notas pendientes y luego confirma estado y temporizador.
// Si la carga inicial no fue segura, no escribe un estado vacío encima de copias recuperables.
// Para acciones IPC: solo publica el cambio después de que el almacenamiento
// principal lo acepte, de modo que el emisor nunca reciba éxito anticipado.
export async function guardarAntesDeAplicar({ siguiente, guardarDatos, aplicarDatos }) {
  const resultado = await guardarDatos(siguiente, { inmediato: true });
  if (!resultado?.ok) {
    const error = new Error(tr('No se pudo guardar el estado local.'));
    error.code = resultado?.errorCode || 'escritura';
    throw error;
  }
  aplicarDatos(siguiente);
  return resultado;
}

// Guarda el borrador de un apunte. Solo lo da por guardado si mientras se
// escribía no llegó texto más nuevo.
export async function guardarNotaPendiente(pendientes, notaId, guardar) {
  const contenido = pendientes[notaId];
  if (contenido === undefined) return null;
  if (!await guardar(notaId, contenido)) throw new Error(tr('No se pudo guardar la nota «{0}».', notaId));
  if (pendientes[notaId] === contenido) delete pendientes[notaId];
  return contenido;
}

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
    if (!await guardarContenido(notaId, contenido)) throw new Error(tr('No se pudo guardar la nota «{0}».', notaId));
    if (contenidosPendientes[notaId] === contenido) delete contenidosPendientes[notaId];
  }

  const resultado = await guardarDatos(datos, { inmediato: true });
  if (!resultado?.ok) {
    const error = new Error(tr('No se pudo guardar el estado local.'));
    error.code = resultado?.errorCode || 'escritura';
    throw error;
  }

  if (temporizador) {
    if (!await escribirTemporizador(temporizador)) throw new Error(tr('No se pudo guardar el temporizador.'));
    desbloquearTemporizador();
  } else if (!temporizadorBloqueado()) {
    const borrado = await borrarTemporizador();
    if (borrado === false) throw new Error(tr('No se pudo limpiar el temporizador guardado.'));
  }
  limpiarEspejo();
  return { guardado: true };
}
