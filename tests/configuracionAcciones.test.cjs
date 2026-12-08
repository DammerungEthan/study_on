const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizarAccionConfiguracion, normalizarContextoConfiguracion } = require('../electron/configuracion.cjs');

test('normaliza preferencias musicales y de movimiento con límites y valores compatibles', () => {
  const contexto = normalizarContextoConfiguracion({ datos: { playlistMusicaInicial: 'concentracion', volumenMusicaInicial: 180, repetirMusica: true, pausarMusicaAlTerminarTemporizador: true, reducirMovimiento: true } });
  assert.equal(contexto.datos.playlistMusicaInicial, 'concentracion');
  assert.equal(contexto.datos.volumenMusicaInicial, 100);
  assert.equal(contexto.datos.repetirMusica, true);
  assert.equal(contexto.datos.pausarMusicaAlTerminarTemporizador, true);
  assert.equal(contexto.datos.reducirMovimiento, true);
  assert.deepEqual(normalizarAccionConfiguracion({ tipo: 'preferencia', campo: 'playlistMusicaInicial', valor: 'general' }), { tipo: 'preferencia', campo: 'playlistMusicaInicial', valor: 'general' });
  assert.throws(() => normalizarAccionConfiguracion({ tipo: 'preferencia', campo: 'playlistMusicaInicial', valor: 'inventada' }), /playlist/);
  assert.throws(() => normalizarAccionConfiguracion({ tipo: 'abrir-musica' }), /no está permitida/);
});

test('rechaza acciones genéricas que pudieran cruzar el puente IPC de Configuración', () => {
  assert.throws(() => normalizarAccionConfiguracion({ tipo: 'abrir-url', url: 'file:///etc/passwd' }), /no está permitida/);
});

test('la pantalla completa al vencer se desactiva por defecto y solo acepta booleanos', () => {
  assert.equal(normalizarContextoConfiguracion({ datos: {} }).datos.mostrarAppAlVencerTemporizador, false);
  assert.equal(normalizarContextoConfiguracion({ datos: { mostrarAppAlVencerTemporizador: true } }).datos.mostrarAppAlVencerTemporizador, true);
  assert.deepEqual(normalizarAccionConfiguracion({ tipo: 'preferencia', campo: 'mostrarAppAlVencerTemporizador', valor: true }), { tipo: 'preferencia', campo: 'mostrarAppAlVencerTemporizador', valor: true });
  assert.throws(() => normalizarAccionConfiguracion({ tipo: 'preferencia', campo: 'mostrarAppAlVencerTemporizador', valor: 'sí' }), /booleana/);
});
