const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { crearOpcionesDialogoGuardar, resolverRutaProtocolo, hayConflictoGitHub, clasificarErrorEscritura, mostrarVentanaPantallaCompleta } = require('../electron/utilidades.cjs');

test('limita filtros y normaliza el nombre de archivo del diálogo', () => {
  const opciones = crearOpcionesDialogoGuardar({
    defaultPath: '../mi nota.md',
    filters: [{ name: 'Markdown', extensions: ['md', 'txt', '../escape'] }, { name: 'Vacío', extensions: [] }]
  }, '/home/test/Documentos');
  assert.deepEqual(opciones, {
    title: 'Guardar archivo',
    defaultPath: path.join('/home/test/Documentos', 'mi nota.md'),
    filters: [{ name: 'Markdown', extensions: ['md', 'txt'] }]
  });
});

test('resuelve la raíz del protocolo y rechaza traversal', () => {
  const raiz = '/app/dist';
  assert.equal(resolverRutaProtocolo(raiz, '/'), path.join(raiz, 'index.html'));
  assert.equal(resolverRutaProtocolo(raiz, '/_expo/static/app.js'), path.join(raiz, '_expo/static/app.js'));
  assert.equal(resolverRutaProtocolo(raiz, '/../secreto'), null);
});

test('detecta cambios remotos y solo permite reemplazo con forzar explícito', () => {
  assert.equal(hayConflictoGitHub('sha-nuevo', 'sha-guardado'), true);
  assert.equal(hayConflictoGitHub('sha-igual', 'sha-igual'), false);
  assert.equal(hayConflictoGitHub('sha-remoto', 'sha-local', true), false);
  assert.equal(hayConflictoGitHub(null, null), false);
  assert.equal(hayConflictoGitHub('sha-creado-en-otra-instancia', null), true);
});

test('clasifica fallos de exportación sin exponer rutas o mensajes del sistema', () => {
  assert.equal(clasificarErrorEscritura({ code: 'ENOSPC', path: '/privado/respaldo.json' }), 'espacio');
  assert.equal(clasificarErrorEscritura({ code: 'EACCES' }), 'permisos');
  assert.equal(clasificarErrorEscritura({ code: 'EFBIG' }), 'limite');
  assert.equal(clasificarErrorEscritura({ code: 'EIO' }), 'escritura');
});

test('restaura y muestra la ventana en pantalla completa al invocarse por preferencia', () => {
  const llamadas = [];
  const ventana = {
    isDestroyed: () => false,
    isMinimized: () => true,
    restore: () => llamadas.push('restore'),
    setFullScreen: valor => llamadas.push(`fullscreen:${valor}`),
    show: () => llamadas.push('show'),
    focus: () => llamadas.push('focus')
  };
  assert.equal(mostrarVentanaPantallaCompleta(ventana), true);
  assert.deepEqual(llamadas, ['restore', 'fullscreen:true', 'show', 'focus']);
  assert.equal(mostrarVentanaPantallaCompleta({ isDestroyed: () => true }), false);
});
