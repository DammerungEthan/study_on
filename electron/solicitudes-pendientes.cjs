const { tr } = require('./i18n.cjs');
function crearRegistroSolicitudes({ setTimeoutFn = setTimeout, clearTimeoutFn = clearTimeout } = {}) {
  const pendientes = new Map();
  return {
    crear(id, timeoutMs, enviar, mensajeTimeout = 'La ventana principal no confirmó el cambio. Puedes comprobar el banco y volver a intentarlo.') {
      return new Promise((resolve, reject) => {
        const temporizador = setTimeoutFn(() => {
          if (!pendientes.has(id)) return;
          pendientes.delete(id);
          reject(new Error(mensajeTimeout));
        }, timeoutMs);
        pendientes.set(id, { resolve, reject, temporizador });
        try { enviar(); }
        catch (error) {
          clearTimeoutFn(temporizador);
          pendientes.delete(id);
          reject(error);
        }
      });
    },
    resolver(id, respuesta) {
      const pendiente = pendientes.get(id);
      if (!pendiente) return false;
      clearTimeoutFn(pendiente.temporizador);
      pendientes.delete(id);
      if (respuesta?.ok === true) pendiente.resolve(respuesta.cancelada === true
        ? { enviada: false, cancelada: true }
        : { enviada: true });
      else pendiente.reject(new Error(typeof respuesta?.error === 'string' ? respuesta.error.slice(0, 500) : tr('No se pudo guardar el cambio.')));
      return true;
    },
    rechazarTodas(mensaje) {
      const rechazadas = pendientes.size;
      for (const [id, pendiente] of pendientes) {
        clearTimeoutFn(pendiente.temporizador);
        pendientes.delete(id);
        pendiente.reject(new Error(mensaje));
      }
      return rechazadas;
    },
    get cantidad() { return pendientes.size; }
  };
}

module.exports = { crearRegistroSolicitudes };
