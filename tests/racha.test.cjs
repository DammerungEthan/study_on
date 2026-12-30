const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { calcularRacha } = cargarModulo('src/datos/estadisticas.js');

const hoy = new Date(2026, 11, 30, 12);

test('la racha cuenta días con tiempo o con repasos, sin duplicarlos', () => {
  const registros = [{ fecha: '2026-12-28' }, { fecha: '2026-12-30' }];
  const repasos = [{ fecha: '2026-12-29' }, { fecha: '2026-12-30' }];
  assert.equal(calcularRacha(registros, repasos, hoy), 3);
  assert.equal(calcularRacha(registros, [], hoy), 1);
  assert.equal(calcularRacha([], [{ fecha: '2026-12-29' }], hoy), 1);
  assert.equal(calcularRacha([], [], hoy), 0);
});
