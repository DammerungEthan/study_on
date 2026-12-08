const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { normalizarDimensionesTabla } = cargarModulo('src/datos/tablasNotas.js');

test('limita filas, columnas y celdas antes de construir una tabla', () => {
  assert.deepEqual(normalizarDimensionesTabla('3', '4'), { filas: 3, columnas: 4, celdas: 12 });
  assert.deepEqual(normalizarDimensionesTabla('999999', '999999'), { filas: 10, columnas: 12, celdas: 120 });
  assert.deepEqual(normalizarDimensionesTabla('30', '1'), { filas: 30, columnas: 1, celdas: 30 });
});
