const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { ajustarAncho, guardarAnchos, leerAnchos, limitesPanel, PANELES } = cargarModulo('src/datos/anchosPaneles.js');

test('las columnas respetan sus límites y dejan sitio a la hoja', () => {
  assert.equal(ajustarAncho('notas', undefined, 1366), PANELES.notas.inicial);
  assert.equal(ajustarAncho('notas', 5, 1366), PANELES.notas.minimo);
  assert.equal(ajustarAncho('notas', 9000, 3000), PANELES.notas.maximo);
  for (const ventana of [1200, 1366, 1920]) {
    const ocupado = ['navegacion', 'cuadernos', 'notas'].reduce((suma, panel) => suma + limitesPanel(panel, ventana).maximo, 0);
    assert.ok(ventana - ocupado >= 300, `${ventana}: ${ocupado}`);
  }
});

test('los anchos guardados dañados se ignoran', () => {
  const caja = {};
  const almacen = { getItem: clave => caja[clave] ?? null, setItem: (clave, valor) => { caja[clave] = valor; } };
  guardarAnchos({ notas: 300 }, almacen);
  assert.deepEqual({ ...leerAnchos(almacen) }, { notas: 300 });
  for (const malo of ['{', 'null', '{"notas":"x","otro":3}']) assert.deepEqual({ ...leerAnchos({ getItem: () => malo }) }, {});
});
