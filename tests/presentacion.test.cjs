const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { calcularAnchoTarjetaUniversidad } = cargarModulo('src/datos/presentacion.js');

test('calcula seis tarjetas iguales usando el ancho real del panel', () => {
  assert.equal(calcularAnchoTarjetaUniversidad(1000), 160);
  assert.equal(calcularAnchoTarjetaUniversidad(800), 130);
  assert.equal(calcularAnchoTarjetaUniversidad(1400), 172);
});

test('mantiene tamaños positivos cuando el panel es estrecho', () => {
  assert.equal(calcularAnchoTarjetaUniversidad(0), 130);
  assert.equal(calcularAnchoTarjetaUniversidad(240, 2, 8), 130);
});
