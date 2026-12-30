const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');

const almacen = new Map();
const asyncStorage = {
  async getItem(clave) { return almacen.get(clave) ?? null; },
  async getAllKeys() { return [...almacen.keys()]; },
  async setItem(clave, valor) { almacen.set(clave, valor); },
  async removeItem(clave) { almacen.delete(clave); }
};
const { guardarNotaPendiente } = cargarModulo('src/datos/flujoPersistencia.js');
const { resumirBorradoMaterias } = cargarModulo('src/datos/resumenBorrado.js');
const storage = cargarModulo('src/datos/almacenamiento.js', { '@react-native-async-storage/async-storage': asyncStorage });

test('lo escrito mientras se guardaba un apunte sigue pendiente', async () => {
  const pendientes = { n: '<p>uno</p>' };
  const guardados = [];
  await guardarNotaPendiente(pendientes, 'n', async (_nota, texto) => { pendientes.n = '<p>uno y dos</p>'; guardados.push(texto); return true; });
  assert.equal(pendientes.n, '<p>uno y dos</p>');
  await guardarNotaPendiente(pendientes, 'n', async (_nota, texto) => { guardados.push(texto); return true; });
  assert.deepEqual(guardados, ['<p>uno</p>', '<p>uno y dos</p>']);
  assert.deepEqual(pendientes, {});
});

test('sin borrador no se escribe nada y un fallo conserva el borrador', async () => {
  let escrituras = 0;
  assert.equal(await guardarNotaPendiente({}, 'n', async () => { escrituras += 1; return true; }), null);
  assert.equal(escrituras, 0);
  const pendientes = { n: '<p>texto</p>' };
  await assert.rejects(guardarNotaPendiente(pendientes, 'n', async () => false));
  assert.equal(pendientes.n, '<p>texto</p>');
});

test('antes de borrar una materia cuenta sus carpetas de apuntes', () => {
  const datos = { semestres: [{ asignaturas: [{ id: 'm', carpetas: [{ id: 'a' }, { id: 'b' }] }] }] };
  assert.equal(resumirBorradoMaterias(datos, ['m']).carpetas, 2);
});

test('las imágenes incrustadas no cuentan para el límite de texto de un apunte', () => {
  const imagen = `<img src="data:image/png;base64,${'A'.repeat(13 * 1024 * 1024)}">`;
  const respaldo = contenido => JSON.stringify({ formato: 'study-on-respaldo', version: 1, datos: { semestres: [{ asignaturas: [{ notas: [{ id: 'n', contenido }] }] }] } });
  assert.doesNotThrow(() => storage.importarRespaldo(respaldo(imagen)));
  assert.throws(() => storage.importarRespaldo(respaldo(`<p>${'a'.repeat(13 * 1024 * 1024)}</p>`)), /12 MB/);
});

test('una imagen perdida no impide preparar el respaldo', async () => {
  almacen.clear();
  await storage.guardarContenidoNota('perdida', 'n', '<p>texto</p><img src="study-on-media:no-existe">');
  const datos = { semestres: [{ asignaturas: [{ notas: [{ id: 'n' }] }] }] };
  await assert.doesNotReject(storage.incluirContenidosNotas(datos, 'perdida', {}, true));
});

// IndexedDB mínimo: la limpieza de imágenes solo actúa cuando existe.
const registros = new Map();
const peticion = (transaccion, result) => { setTimeout(() => transaccion.oncomplete?.(), 0); return { result }; };
const base = {
  transaction() {
    const t = {};
    t.objectStore = () => ({
      put: (valor, clave) => { registros.set(clave, valor); return peticion(t, clave); },
      get: clave => peticion(t, registros.get(clave)),
      delete: clave => { registros.delete(clave); return peticion(t); },
      getAllKeys: () => { const s = { result: [...registros.keys()] }; setTimeout(() => { s.onsuccess?.(); t.oncomplete?.(); }, 0); return s; }
    });
    return t;
  }
};

test('una imagen que pasó por el editor no se borra hasta el siguiente arranque', async t => {
  global.indexedDB = { open() { const s = {}; setTimeout(() => { s.result = base; s.onsuccess?.(); }, 0); return s; } };
  t.after(() => { delete global.indexedDB; });
  almacen.clear();
  await storage.guardarImagenNota('r', 'editada', new Blob(['a']), 'n');
  await storage.guardarImagenNota('r', 'ajena', new Blob(['b']), 'n');
  storage.retenerImagen('editada');
  await storage.guardarContenidoNota('r', 'n', '<img src="study-on-media:editada"><img src="study-on-media:ajena">');
  // Se quitan las dos del apunte: la del editor puede volver con Deshacer o Pegar.
  await storage.guardarContenidoNota('r', 'n', '<p>sin imágenes</p>');
  assert.ok(await storage.leerImagenNota('r', 'editada'));
  assert.equal(await storage.leerImagenNota('r', 'ajena'), null);
});
