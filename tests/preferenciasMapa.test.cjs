const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { anioMapaPorDefecto } = cargarModulo('src/datos/preferenciasMapa.js');

test('el mapa anual de Estudio activo abre en el año local actual', () => {
  assert.equal(anioMapaPorDefecto(), new Date().getFullYear());
});
