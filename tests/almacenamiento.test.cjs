const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');

const almacen = new Map();
let fallarLectura = false;
let fallarEscritura = false;
let fallarBorrado = false;
let fallarEnClave = null;
let nombreErrorEscritura = 'QuotaExceededError';
const asyncStorage = {
  async getItem(clave) { if (fallarLectura) throw new Error('cuota/lectura denegada'); return almacen.get(clave) ?? null; },
  async getAllKeys() { return [...almacen.keys()]; },
  async setItem(clave, valor) { if (fallarEscritura || clave === fallarEnClave) throw Object.assign(new Error('fallo interno de almacenamiento'), { name: nombreErrorEscritura }); almacen.set(clave, valor); },
  async removeItem(clave) { if (fallarBorrado) throw new Error('permiso denegado'); almacen.delete(clave); }
};
const storage = cargarModulo('src/datos/almacenamiento.js', { '@react-native-async-storage/async-storage': asyncStorage });

test('restaura cuerpos de notas antes de devolver el estado recuperado', async () => {
  const guardados = new Map();
  const paquete = { proyectos: [{ id: 'p', notas: [{ titulo: 'Proyecto', contenido: '<p>Texto</p>' }] }], semestres: [{ asignaturas: [{ notas: [{ id: 'n', titulo: 'Integral', contenido: '<span data-latex="x">x</span>' }] }] }] };
  const resultado = await storage.restaurarContenidosRespaldo(paquete, {
    clave: 'restaurar', sanitizar: contenido => contenido,
    separarImagenes: async contenido => contenido,
    guardarContenidos: async (_clave, contenidos) => { Object.entries(contenidos).forEach(([notaId, contenido]) => guardados.set(notaId, contenido)); return true; },
    generarId: () => 'id-generado'
  });
  assert.equal(guardados.get(resultado.datos.proyectos[0].notas[0].id), '<p>Texto</p>');
  assert.equal(resultado.contenidos.n, '<span data-latex="x">x</span>');
  assert.deepEqual(paquete.proyectos[0].notas[0].contenido, '<p>Texto</p>');
});

test('no entrega un estado para instalar si falla guardar una nota restaurada', async () => {
  await assert.rejects(storage.restaurarContenidosRespaldo({ semestres: [{ asignaturas: [{ notas: [{ id: 'n', contenido: '<p>nota</p>' }] }] }] }, {
    clave: 'restaurar', sanitizar: html => html, separarImagenes: async html => html,
    guardarContenidos: async () => false, generarId: () => 'id'
  }), /No se pudieron guardar todos los apuntes/);
});

test('permite preparar las notas sin escribirlas antes de confirmar el estado principal', async () => {
  let escrituras = 0;
  const resultado = await storage.restaurarContenidosRespaldo({ semestres: [{ asignaturas: [{ notas: [{ id: 'n', contenido: '<p>nueva</p>' }] }] }] }, {
    clave: 'restauracion-diferida', sanitizar: html => html, separarImagenes: async html => html,
    guardarContenidos: async () => { escrituras += 1; return true; }, generarId: () => 'id', diferirGuardado: true
  });
  assert.equal(escrituras, 0);
  assert.equal(resultado.contenidos.n, '<p>nueva</p>');
});

test('instala metadatos y notas como un lote y revierte el fallback si falla una escritura', async () => {
  almacen.clear();
  almacen.set('perfil', 'estado anterior');
  almacen.set('perfil:nota:n1', 'nota anterior');
  fallarEnClave = 'perfil:nota:n1';
  const resultado = await storage.guardarDatosConContenidos('perfil', { tareas: [{ id: 'nueva' }] }, { n1: '<p>nueva nota</p>' });
  fallarEnClave = null;
  assert.equal(resultado.ok, false);
  assert.equal(almacen.get('perfil'), 'estado anterior');
  assert.equal(almacen.get('perfil:nota:n1'), 'nota anterior');
});

test('guarda, carga y respalda el cuerpo de una nota con fórmula e imagen referenciada', async () => {
  almacen.clear();
  const datos = { proyectos: [], semestres: [{ asignaturas: [{ notas: [{ id: 'n-1', titulo: 'Cálculo' }] }] }] };
  const cuerpo = '<p>Integral</p><span class="formula-matematica" data-latex="\\int_0^1 x dx"></span><img src="study-on-media:img-1">';
  assert.equal(await storage.guardarContenidoNota('test', 'n-1', cuerpo), true);
  assert.equal(await storage.leerContenidoNota('test', 'n-1'), cuerpo);
  const respaldo = await storage.incluirContenidosNotas(datos, 'test');
  assert.equal(respaldo.semestres[0].asignaturas[0].notas[0].contenido, cuerpo);
  assert.equal((await storage.importarRespaldo(storage.exportarRespaldo(respaldo))).semestres[0].asignaturas[0].notas[0].contenido, cuerpo);
});

test('el respaldo portable conserva calificaciones por asignatura y es importable', () => {
  const datos = {
    preferenciasMetricas: { orden: ['actividad'], visibles: ['actividad'] },
    preguntasEstudio: [{ id: 'q1', pregunta: '¿Qué es una integral? $$\\int f(x)dx$$', respuesta: 'Una operación de acumulación.', imagenesPregunta: ['data:image/png;base64,AAAA'], imagenesRespuesta: ['data:image/jpeg;base64,BBBB'], asignaturaId: 'mat-1', proximaRevision: '2026-12-06' }],
    historialRepasosEstudio: [{ id: 'r1', preguntaId: 'q1', asignaturaId: 'mat-1', fecha: '2026-12-05', resultado: 'bien' }],
    semestres: [{ id: 's1', asignaturas: [{ id: 'a1', nombre: 'Cálculo', evaluaciones: [
      { id: 'c1', nombre: 'Parcial', nota: 4.2, porcentaje: 30 }
    ] }] }],
    evaluaciones: [{ id: 'programada', titulo: 'Quiz', fecha: '2026-12-10' }]
  };
  const importado = storage.importarRespaldo(storage.exportarRespaldo(datos));
  const exportado = JSON.parse(storage.exportarRespaldo(datos));
  assert.equal(exportado.schemaVersion, 1);
  assert.equal(exportado.appVersion, '1.6.0');
  assert.deepEqual(importado.preferenciasMetricas, datos.preferenciasMetricas);
  assert.deepEqual(importado.preguntasEstudio, datos.preguntasEstudio);
  assert.deepEqual(importado.historialRepasosEstudio, datos.historialRepasosEstudio);
  assert.deepEqual(importado.semestres[0].asignaturas[0].evaluaciones, datos.semestres[0].asignaturas[0].evaluaciones);
  assert.equal(importado.evaluaciones[0].id, 'programada');
});

test('mantiene compatibilidad con respaldo antiguo y rechaza un esquema futuro sin tocarlo', () => {
  const antiguo = JSON.stringify({ formato: 'study-on-respaldo', version: 1, datos: { tareas: [{ id: 't1', texto: 'Anterior' }] } });
  assert.equal(storage.importarRespaldo(antiguo).tareas[0].id, 't1');
  assert.equal(storage.importarRespaldo(JSON.stringify({ tareas: [{ id: 't2', texto: 'Formato directo' }] })).tareas[0].id, 't2');
  assert.throws(() => storage.importarRespaldo(JSON.stringify({ formato: 'respaldo-ajeno', datos: { tareas: [] } })), /formato de respaldo no es compatible/);
  const futuro = JSON.stringify({ formato: 'study-on-respaldo', schemaVersion: 2, appVersion: '2.0.0', datos: { tareas: [] } });
  assert.throws(() => storage.importarRespaldo(futuro), /versión de Study On más nueva/);
  assert.match(futuro, /schemaVersion/);
  for (const schemaVersion of ['2', 0, -1, 1.5]) {
    const corrupto = JSON.stringify({ formato: 'study-on-respaldo', schemaVersion, datos: { tareas: [] } });
    assert.throws(() => storage.importarRespaldo(corrupto), /número de esquema inválido/);
  }
  assert.throws(() => storage.importarRespaldo(JSON.stringify({ formato: 'study-on-respaldo', schemaVersion: 1, appVersion: {}, datos: { tareas: [] } })), /versión de aplicación inválida/);
});

test('rechaza exportar un JSON que después no podría importarse por tamaño', () => {
  const grande = { tareas: [{ texto: 'x'.repeat(50 * 1024 * 1024) }] };
  assert.throws(() => storage.exportarRespaldo(grande), /no se podrá importar/);
});

test('prepara la estimación de tamaño portable sin referencia de límite indefinida', async () => {
  await assert.doesNotReject(storage.incluirContenidosNotas({ proyectos: [], semestres: [] }, 'exportar-vacio', {}, true));
});

test('incluye y restaura los cuerpos de notas en la papelera de proyectos', async () => {
  const cuerpo = '<p>Apunte archivado</p>';
  const datos = { proyectos: [{ id: 'p', notas: [], notasEliminadas: [{ id: 'n-trash', titulo: 'Borrador', contenido: cuerpo }] }] };
  const respaldo = await storage.incluirContenidosNotas(datos, 'papelera');
  assert.equal(respaldo.proyectos[0].notasEliminadas[0].contenido, cuerpo);
  const contenidos = new Map();
  const restaurado = await storage.restaurarContenidosRespaldo(respaldo, {
    clave: 'papelera-restaurada', sanitizar: html => html, separarImagenes: async html => html,
    guardarContenidos: async (_clave, valores) => { Object.entries(valores).forEach(([key, value]) => contenidos.set(key, value)); return true; },
    generarId: () => 'nuevo-id'
  });
  assert.equal(restaurado.datos.proyectos[0].notasEliminadas[0].id, 'n-trash');
  assert.equal(contenidos.get('n-trash'), cuerpo);
});

test('distingue datos válidos, vacío y JSON corrupto sin reemplazar datos válidos', async () => {
  almacen.clear();
  const clave = 'app-state';
  almacen.set(clave, storage.envolverDatos({ tareas: [{ id: 'conservada' }] }, 2));
  const valido = await storage.cargarDatos(clave);
  assert.equal(valido.datos.tareas[0].id, 'conservada');
  assert.equal(valido.origen, 'AsyncStorage');
  almacen.set(clave, '{ roto');
  const corrupto = await storage.cargarDatos(clave);
  assert.equal(corrupto.datos, null);
  assert.equal(corrupto.corruptos, 1);
  assert.throws(() => storage.importarRespaldo('{ roto'));
  assert.throws(() => storage.importarRespaldo(JSON.stringify({ formato: 'study-on-respaldo', version: 1, datos: { tareas: 'no es una lista' } })), /debe ser una lista/);
  assert.throws(() => storage.importarRespaldo(JSON.stringify({ formato: 'study-on-respaldo', version: 1, datos: { semestres: [{ asignaturas: [null] }] } })), /no es válida/);
});

test('elimina el cuerpo guardado de forma idempotente', async () => {
  almacen.clear();
  await storage.guardarContenidoNota('test', 'borrar', '<p>Nota</p>');
  await storage.borrarContenidoNota('test', 'borrar');
  assert.equal(await storage.leerContenidoNota('test', 'borrar'), null);
});

test('informa si no pudo borrar un contenido en el almacenamiento local', async () => {
  almacen.clear();
  await storage.guardarContenidoNota('test', 'borrar-falla', '<p>Conservar</p>');
  fallarBorrado = true;
  try {
    await assert.rejects(storage.borrarContenidoNota('test', 'borrar-falla'), /No se pudo borrar el contenido/);
  } finally {
    fallarBorrado = false;
  }
  assert.equal(await storage.leerContenidoNota('test', 'borrar-falla'), '<p>Conservar</p>');
});

test('un almacenamiento vacío no se confunde con una lectura fallida', async () => {
  almacen.clear();
  fallarLectura = false;
  assert.equal((await storage.cargarDatos('vacio')).datos, null);
  fallarLectura = true;
  const resultado = await storage.cargarDatos('ilegible');
  assert.equal(resultado.datos, null);
  assert.match(resultado.error, /AsyncStorage/);
  fallarLectura = false;
});

test('informa si no pudo apartar el respaldo corrupto para recuperación', async () => {
  almacen.clear();
  fallarLectura = false;
  almacen.set('corrupto-sin-copia', '{ roto');
  fallarEscritura = true;
  try {
    const resultado = await storage.cargarDatos('corrupto-sin-copia');
    assert.equal(resultado.copiaDañadaNoArchivada, true);
    assert.match(resultado.error, /No se pudo apartar/);
  } finally {
    fallarEscritura = false;
    almacen.clear();
  }
});

test('informa el fallo de escritura cuando se agota la cuota del fallback', async () => {
  almacen.clear();
  fallarEscritura = true;
  const resultado = await storage.guardarDatos('cuota', { notas: [] });
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errorCode, 'espacio');
  fallarEscritura = false;
});

test('clasifica permisos y fallos generales sin devolver mensajes técnicos del almacenamiento', async () => {
  almacen.clear();
  fallarEscritura = true;
  try {
    nombreErrorEscritura = 'SecurityError';
    const permisos = await storage.guardarDatos('permisos', { tareas: [] });
    assert.equal(permisos.errorCode, 'permisos');
    assert.equal(permisos.error, undefined);
    nombreErrorEscritura = 'UnknownError';
    const generico = await storage.guardarDatos('fallo', { tareas: [] });
    assert.equal(generico.errorCode, 'escritura');
    assert.equal(generico.error, undefined);
  } finally {
    fallarEscritura = false;
    nombreErrorEscritura = 'QuotaExceededError';
  }
});

test('migra imagen base64 a Blob y cambia el HTML solo tras guardar con éxito', async () => {
  const atributos = { src: 'data:image/png;base64,iVBORw==' };
  const imagen = { getAttribute: clave => atributos[clave] || null, setAttribute: (clave, valor) => { atributos[clave] = valor; } };
  let blobGuardado;
  await storage.migrarNodosImagenBase64([imagen], 'img-test', 'n1', async (_clave, id, blob, notaId) => {
    assert.equal(id, 'imagen-1'); assert.equal(notaId, 'n1'); blobGuardado = blob; return true;
  }, () => 'imagen-1');
  assert.equal(blobGuardado.type, 'image/png');
  assert.deepEqual([...new Uint8Array(await blobGuardado.arrayBuffer())], [137, 80, 78, 71]);
  assert.equal(atributos.src, 'study-on-media:imagen-1');
  assert.equal(atributos['data-study-media'], 'imagen-1');
});

test('conserva la imagen base64 en HTML si no pudo persistir el Blob', async () => {
  const src = 'data:image/png;base64,iVBORw==';
  const atributos = { src };
  const imagen = { getAttribute: clave => atributos[clave] || null, setAttribute: (clave, valor) => { atributos[clave] = valor; } };
  await storage.migrarNodosImagenBase64([imagen], 'img-test', 'n1', async () => false, () => 'no-guardar');
  assert.equal(atributos.src, src);
  assert.equal(atributos['data-study-media'], undefined);
});

test('lee el fallback nuevo en lugar del valor viejo si falla una escritura de IndexedDB', async t => {
  const registros = new Map();
  let fallarPut = false;
  const base = {
    objectStoreNames: { contains: () => true },
    transaction() {
      const transaccion = {};
      transaccion.objectStore = () => ({
        put(valor, clave) {
          if (fallarPut) throw new Error('cuota IndexedDB agotada');
          registros.set(clave, valor);
          setTimeout(() => transaccion.oncomplete?.(), 0);
          return { result: clave };
        },
        get(clave) {
          const solicitud = { result: registros.get(clave) };
          setTimeout(() => transaccion.oncomplete?.(), 0);
          return solicitud;
        },
        delete(clave) {
          registros.delete(clave);
          setTimeout(() => transaccion.oncomplete?.(), 0);
          return { result: undefined };
        },
        getAllKeys() {
          const solicitud = { result: [...registros.keys()] };
          setTimeout(() => { solicitud.onsuccess?.(); transaccion.oncomplete?.(); }, 0);
          return solicitud;
        }
      });
      return transaccion;
    }
  };
  global.indexedDB = {
    open() {
      const solicitud = {};
      setTimeout(() => {
        solicitud.result = base;
        solicitud.onsuccess?.();
      }, 0);
      return solicitud;
    }
  };
  t.after(() => { delete global.indexedDB; });

  almacen.clear();
  assert.equal(await storage.escribirClave('fallback-coherente', 'versión anterior'), true);
  fallarPut = true;
  assert.equal(await storage.escribirClave('fallback-coherente', 'versión nueva'), true);
  assert.equal(await storage.leerClave('fallback-coherente'), 'versión nueva');

  fallarPut = false;
  // Con IndexedDB sano no se usa la reserva y se retira la copia anterior.
  almacen.set('perfil-sano', 'copia de reserva obsoleta');
  const sano = await storage.guardarDatos('perfil-sano', { tareas: [] });
  assert.deepEqual(sano, { ok: true, almacenamiento: 'IndexedDB' });
  assert.equal(almacen.has('perfil-sano'), false);
  assert.equal(JSON.parse(registros.get('perfil-sano')).datos.tareas.length, 0);
  assert.equal(await storage.guardarImagenNota('lote', 'img-1', new Blob(['imagen']), 'n1'), true);
  fallarPut = true;
  assert.equal(await storage.guardarContenidosNotasEnLote('lote', { n1: '<p>uno</p><img src="study-on-media:img-1">', n2: '<p>dos</p>' }), true);
  assert.equal(await storage.leerContenidoNota('lote', 'n1'), '<p>uno</p><img src="study-on-media:img-1">');
  assert.equal(await storage.leerContenidoNota('lote', 'n2'), '<p>dos</p>');
  assert.ok(await storage.leerImagenNota('lote', 'img-1'), 'la limpieza debe conservar el medio usado desde AsyncStorage');

  fallarPut = false;
  assert.equal(await storage.guardarImagenNota('lote', 'img-huerfana', new Blob(['sin uso']), 'nota-huerfana'), true);
  assert.equal(await storage.guardarContenidoNota('lote', 'nota-huerfana', '<p>sin imagen</p>'), true);
  assert.equal(await storage.leerImagenNota('lote', 'img-huerfana'), null, 'la limpieza debe retirar medios realmente huérfanos');
  assert.equal(await storage.guardarContenidosNotasEnLote('lote', { n3: '<p>tres</p>' }), true);
  assert.equal(await storage.leerContenidoNota('lote', 'n3'), '<p>tres</p>');
});
