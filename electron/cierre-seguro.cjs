const { tr } = require('./i18n.cjs');
const CANAL_PREPARAR_CIERRE = 'app:preparar-cierre';
const CANAL_CONFIRMAR_CIERRE = 'app:confirmar-cierre';
const CANAL_CIERRE_FALLIDO = 'app:cierre-fallido';

function instalarCierreSeguro({ ventana, ipcMain, comprobarEmisor, timeoutMs = 15000 }) {
  let cierrePendiente = false;
  let cierreConfirmado = false;
  let temporizador;

  const cerrarSiListo = async (evento, guardado) => {
    comprobarEmisor(evento);
    if (evento.sender !== ventana.webContents) throw new Error(tr('La confirmación no pertenece a la ventana principal.'));
    if (!cierrePendiente) return false;

    clearTimeout(temporizador);
    cierrePendiente = false;
    if (guardado !== true) {
      ventana.webContents.send(CANAL_CIERRE_FALLIDO);
      return false;
    }

    cierreConfirmado = true;
    ventana.close();
    return true;
  };

  const alCerrar = evento => {
    if (cierreConfirmado) return;
    evento.preventDefault();
    if (cierrePendiente) return;

    cierrePendiente = true;
    ventana.webContents.send(CANAL_PREPARAR_CIERRE);
    temporizador = setTimeout(() => {
      cierrePendiente = false;
      ventana.webContents.send(CANAL_CIERRE_FALLIDO);
    }, timeoutMs);
    temporizador.unref?.();
  };

  ipcMain.handle(CANAL_CONFIRMAR_CIERRE, cerrarSiListo);
  ventana.on('close', alCerrar);
  ventana.once('closed', () => {
    clearTimeout(temporizador);
    ipcMain.removeHandler?.(CANAL_CONFIRMAR_CIERRE);
  });

  return { alCerrar, cerrarSiListo };
}

module.exports = { instalarCierreSeguro, CANAL_PREPARAR_CIERRE, CANAL_CONFIRMAR_CIERRE, CANAL_CIERRE_FALLIDO };
