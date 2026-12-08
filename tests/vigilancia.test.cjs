const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { observarCambios } = require('../electron/vigilancia.cjs');

test('registra vigilancia sobre rutas absolutas sin referencia path indefinida', () => {
  const observadas = [];
  let cerrar;
  const fs = {
    watch(ruta) {
      observadas.push(ruta);
      return { close() {} };
    }
  };
  const ventana = {
    isDestroyed: () => false,
    once: (_evento, callback) => { cerrar = callback; },
    webContents: { reload() {} }
  };

  assert.doesNotThrow(() => observarCambios({ ventana, carpetaAplicacion: '/app/study-on', fs, spawn() {} }));
  assert.ok(observadas.includes(path.join('/app/study-on', 'src')));
  assert.ok(observadas.includes(path.join('/app/study-on', 'package.json')));
  cerrar();
});
