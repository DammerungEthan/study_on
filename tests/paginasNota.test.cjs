const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { ALTO_UTIL, HOJA, altoDeHojas, altoDeSalto, hojaDe, hojasNecesarias } = cargarModulo('src/datos/paginasNota.js');
const paso = HOJA.alto + HOJA.separacion;

test('el contenido pasa a otra hoja justo cuando deja de caber', () => {
  assert.equal(hojasNecesarias(0), 1);
  assert.equal(hojasNecesarias(ALTO_UTIL), 1);
  assert.equal(hojasNecesarias(ALTO_UTIL + 2), 2);
  assert.equal(hojasNecesarias(paso + 10), 2);
  assert.equal(hojasNecesarias(paso + ALTO_UTIL + 2), 3);
  assert.equal(altoDeHojas(3), HOJA.alto * 3 + HOJA.separacion * 2);
});

test('un salto manual llega exactamente al final de su hoja', () => {
  assert.equal(altoDeSalto(0), ALTO_UTIL);
  assert.equal(altoDeSalto(100), ALTO_UTIL - 100);
  assert.equal(altoDeSalto(paso + 100), ALTO_UTIL - 100);
  assert.equal(hojaDe(paso - 1), 1);
  assert.equal(hojaDe(paso), 2);
});

test('A4 cambia el alto útil de cada hoja y volver a carta lo restaura', () => {
  const modulo = cargarModulo('src/datos/paginasNota.js');
  modulo.usarTamanoHoja('a4');
  assert.equal(modulo.HOJA.papel, 'A4');
  assert.equal(modulo.hojasNecesarias(960), 1);
  modulo.usarTamanoHoja('desconocido');
  assert.equal(modulo.HOJA.papel, 'letter');
  assert.equal(modulo.hojasNecesarias(960), 2);
});
