const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { calcularAnchoTarjetaUniversidad } = cargarModulo('src/datos/presentacion.js');
const { crearEstilosGlobales } = cargarModulo('src/datos/estilosWeb.js');
const { PALETAS } = cargarModulo('src/datos/constantes.js');

test('calcula seis tarjetas iguales usando el ancho real del panel', () => {
  assert.equal(calcularAnchoTarjetaUniversidad(1000), 160);
  assert.equal(calcularAnchoTarjetaUniversidad(800), 130);
  assert.equal(calcularAnchoTarjetaUniversidad(1400), 172);
});

test('mantiene tamaños positivos cuando el panel es estrecho', () => {
  assert.equal(calcularAnchoTarjetaUniversidad(0), 130);
  assert.equal(calcularAnchoTarjetaUniversidad(240, 2, 8), 130);
});

test('aplica y limita la escala de interfaz global en las ventanas web', () => {
  assert.match(crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'clasico', false, 115), /#root \{ zoom: 115%; \}/);
  assert.match(crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'clasico', false, 200), /#root \{ zoom: 125%; \}/);
  assert.match(crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'clasico', false, 50), /#root \{ zoom: 85%; \}/);
});

test('refuerza el trazo tipográfico solo en fondos claros', () => {
  assert.match(crearEstilosGlobales(PALETAS.Lavanda), /-webkit-text-stroke: \.12px currentColor/);
  assert.doesNotMatch(crearEstilosGlobales(PALETAS['Violeta nocturno']), /-webkit-text-stroke: \.12px currentColor/);
  const estilos = crearEstilosGlobales(PALETAS.Lavanda);
  assert.match(estilos, /button:not\(\.study-project-tree-toggle\):not\(\.study-project-tree-name\):not\(\.study-project-tree-add\)/);
  assert.match(estilos, /#root \.study-project-tree-row \{ border: 0 !important/);
});
