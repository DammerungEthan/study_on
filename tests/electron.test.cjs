const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { crearOpcionesDialogoGuardar, resolverRutaProtocolo, hayConflictoGitHub } = require('../electron/utilidades.cjs');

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
