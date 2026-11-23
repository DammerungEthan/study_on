const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { instalarCierreSeguro, CANAL_PREPARAR_CIERRE, CANAL_CONFIRMAR_CIERRE, CANAL_CIERRE_FALLIDO } = require('../electron/cierre-seguro.cjs');

function crearVentana() {
  const ventana = new EventEmitter();
  const enviados = [];
  ventana.webContents = {
    send: canal => enviados.push(canal)
  };
  ventana.close = () => { ventana.cerrada = true; };
  return { ventana, enviados };
}

function crearIpc() {
  const handlers = new Map();
  return {
    handlers,
    handle: (canal, handler) => handlers.set(canal, handler),
    removeHandler: canal => handlers.delete(canal)
  };
}

test('retiene el cierre hasta que el renderer confirma que guardó', async () => {
  const { ventana, enviados } = crearVentana();
  const ipcMain = crearIpc();
  instalarCierreSeguro({ ventana, ipcMain, comprobarEmisor: () => {}, timeoutMs: 1000 });
  let prevenido = false;
  ventana.emit('close', { preventDefault: () => { prevenido = true; } });

  assert.equal(prevenido, true);
  assert.equal(ventana.cerrada, undefined);
  assert.deepEqual(enviados, [CANAL_PREPARAR_CIERRE]);
  assert.equal(await ipcMain.handlers.get(CANAL_CONFIRMAR_CIERRE)({ sender: ventana.webContents }, true), true);
  assert.equal(ventana.cerrada, true);
});

test('cancela el intento de cierre si el guardado falla', async () => {
  const { ventana, enviados } = crearVentana();
  const ipcMain = crearIpc();
  instalarCierreSeguro({ ventana, ipcMain, comprobarEmisor: () => {}, timeoutMs: 1000 });
  ventana.emit('close', { preventDefault() {} });

  assert.equal(await ipcMain.handlers.get(CANAL_CONFIRMAR_CIERRE)({ sender: ventana.webContents }, false), false);
  assert.equal(ventana.cerrada, undefined);
  assert.deepEqual(enviados, [CANAL_PREPARAR_CIERRE, CANAL_CIERRE_FALLIDO]);
});

test('rechaza confirmar cierre desde otra ventana', async () => {
  const { ventana } = crearVentana();
  const ipcMain = crearIpc();
  instalarCierreSeguro({ ventana, ipcMain, comprobarEmisor: () => {}, timeoutMs: 1000 });
  ventana.emit('close', { preventDefault() {} });

  await assert.rejects(
    ipcMain.handlers.get(CANAL_CONFIRMAR_CIERRE)({ sender: {} }, true),
    /ventana principal/
  );
  assert.equal(ventana.cerrada, undefined);
});
