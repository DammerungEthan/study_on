const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { milisegundosTranscurridos } = cargarModulo('src/datos/estadisticas.js');
const { normalizarTemporizadorPersistido } = cargarModulo('src/datos/temporizadorPersistido.js');

test('el cronómetro acumula tiempo real desde la marca temporal', () => {
  assert.equal(milisegundosTranscurridos({ running: true, inicioTramo: 1000, tiempoAcumuladoMs: 5000 }, 9000), 13000);
});

test('un temporizador pausado conserva lo acumulado y no añade tiempo', () => {
  assert.equal(milisegundosTranscurridos({ running: false, inicioTramo: 1000, tiempoAcumuladoMs: 5000 }, 9000), 5000);
});

test('no devuelve tiempo negativo ante una marca futura', () => {
  assert.equal(milisegundosTranscurridos({ running: true, inicioTramo: 9000, tiempoAcumuladoMs: 0 }, 1000), 0);
});

test('normaliza un cronómetro persistido válido', () => {
  const timer = normalizarTemporizadorPersistido(JSON.stringify({
    running: true, mode: 'stopwatch', inicioTramo: 1000, tiempoAcumuladoMs: 12500, target: { tareaId: 't-1' }
  }));
  assert.equal(timer.elapsedSec, 12);
  assert.equal(timer.target.tareaId, 't-1');
});

test('rechaza valores corruptos sin lanzar y preserva un temporizador completo', () => {
  assert.equal(normalizarTemporizadorPersistido('{ json roto'), null);
  assert.equal(normalizarTemporizadorPersistido('null'), null);
  assert.equal(normalizarTemporizadorPersistido(JSON.stringify({ running: true, mode: 'countdown', inicioTramo: 1000, tiempoAcumuladoMs: -1, durationSec: 1500 })), null);
  const countdown = normalizarTemporizadorPersistido({
    running: false, mode: 'countdown', inicioTramo: null, tiempoAcumuladoMs: 30000, durationSec: 1500, target: {}
  });
  assert.equal(countdown.durationSec, 1500);
  assert.equal(countdown.running, false);
});
