const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizarBibliotecaMusica, alternarPistaEnPlaylist } = require('../electron/biblioteca-musica.cjs');

const idA = '12345678-1234-1234-1234-123456789012';
const idB = '22345678-1234-1234-1234-123456789012';
const extensiones = new Set(['.mp3', '.wav', '.ogg']);
const pista = (id, extra = {}) => ({ id, nombre: 'Track', extension: '.mp3', bytes: 128, ...extra });

test('migra bibliotecas antiguas y coloca todas sus pistas en General', () => {
  const actual = normalizarBibliotecaMusica([pista(idA), pista(idB)], extensiones, 1000);
  assert.deepEqual(actual.playlists, { general: [idA, idB], concentracion: [] });
});

test('filtra ids inválidos, duplicados y referencias a pistas inexistentes', () => {
  const actual = normalizarBibliotecaMusica({ pistas: [pista(idA), pista('bad'), pista(idB, { extension: '.flac' })], playlists: { general: [idA, idA, idB], concentracion: ['bad'] } }, extensiones, 1000);
  assert.deepEqual(actual.pistas.map(item => item.id), [idA]);
  assert.deepEqual(actual.playlists, { general: [idA], concentracion: [] });
});

test('permite listas independientes, añade y quita sin duplicar ni borrar pista', () => {
  const listas = { general: [idA], concentracion: [] };
  const agregada = alternarPistaEnPlaylist(listas, idA, 'concentracion');
  assert.deepEqual(agregada, { general: [idA], concentracion: [idA] });
  assert.deepEqual(alternarPistaEnPlaylist(agregada, idA, 'concentracion'), listas);
  assert.throws(() => alternarPistaEnPlaylist(listas, idA, 'otra'), /playlist/);
});
