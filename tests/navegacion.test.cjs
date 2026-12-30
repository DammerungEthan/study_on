const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { calcularDesplazamientoTimeline, paginaTrasAtajo, PAGINAS } = cargarModulo('src/datos/navegacion.js');

test('centra la columna del día elegido en el timeline', () => {
  const posicion = calcularDesplazamientoTimeline('2026-11-22', 2026, 9000, 900);
  const centroColumna = posicion + 450;
  assert.ok(Math.abs(centroColumna - (44 + 325 * 24 + 12)) < 1);
});

test('limita el desplazamiento entre los extremos disponibles', () => {
  assert.equal(calcularDesplazamientoTimeline('2026-01-01', 2026, 2000, 900), 0);
  assert.equal(calcularDesplazamientoTimeline('2026-12-31', 2026, 2000, 900), 1100);
});

test('Ctrl+1–6 siguen el orden del menú lateral', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => paginaTrasAtajo('inicio', { key: String(n), code: `Digit${n}` })), PAGINAS);
  assert.equal(paginaTrasAtajo('inicio', { key: '7', code: 'Digit7' }), null);
  assert.equal(paginaTrasAtajo('inicio', { key: '&', code: 'Digit7', shiftKey: true }), null);
});

test('Ctrl+Tab recorre las secciones en círculo', () => {
  assert.equal(paginaTrasAtajo('calendario', { key: 'Tab' }), 'apuntes');
  assert.equal(paginaTrasAtajo('proyectos', { key: 'Tab' }), 'inicio');
  assert.equal(paginaTrasAtajo('inicio', { key: 'Tab', shiftKey: true }), 'proyectos');
});
