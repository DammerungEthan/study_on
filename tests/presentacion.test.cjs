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
  assert.match(estilos, /button:not\(\[data-study-project-tree-toggle\]\):not\(\[data-study-project-tree-name\]\):not\(\[data-study-project-tree-add\]\)/);
  assert.match(estilos, /#root \[data-study-project-tree-row\] \{ border: 0 !important/);
});

test('mantiene menu y acciones de música sin borde aunque el estilo global sea Clásico o Moderno', () => {
  for (const estilo of ['clasico', 'moderno']) {
    const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', estilo);
    const selectorGlobal = css.slice(css.indexOf('button:not('), css.indexOf('#root [data-study-project-tree-row]'));
    assert.match(selectorGlobal, /not\(\[data-study-main-menu\]\)/);
    assert.match(selectorGlobal, /not\(\[data-study-music-track-action\]\)/);
    const excepciones = css.slice(css.indexOf('Overrides after the global variant rules'));
    assert.match(excepciones, /#root button\[data-study-main-menu\][\s\S]*border: 0 !important; border-width: 0 !important; border-style: none !important/);
    assert.match(excepciones, /#root button\[data-study-music-track-action\][\s\S]*border: 0 !important; border-width: 0 !important; border-style: none !important/);
  }
});

test('las últimas reglas globales neutralizan los bordes de la barra, grupos de mazos y árbol de proyectos', () => {
  for (const estilo of ['clasico', 'moderno']) {
    const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', estilo);
    const ultimasReglas = css.slice(css.indexOf('Última barrera contra la variante global'));
    assert.match(ultimasReglas, /\[data-study-window-chrome\] \[role="button"\][\s\S]*border: 0 !important; border-width: 0 !important/);
    assert.match(ultimasReglas, /\[data-study-deck-sidebar\] \[role="button"\]\[data-study-deck-group-heading\][\s\S]*border-style: none !important/);
    assert.match(ultimasReglas, /\[data-study-project-tree-row\] \[role="button"\][\s\S]*box-shadow: none !important/);
    assert.match(ultimasReglas, /\[data-study-window-action-input\][\s\S]*border: 0 !important/);
  }
});

test('los campos de búsqueda eliminan el borde interno duplicado y conservan el foco accesible', () => {
  const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'moderno');
  assert.match(css, /input\[data-study-search-input\][\s\S]*border: 0 !important; border-width: 0 !important; border-style: none !important/);
  assert.match(css, /input:focus-visible[\s\S]*outline: 2px solid/);
});

test('las filas de listas sin tarjeta pueden conservar un separador fino', () => {
  for (const tema of [PALETAS.Lavanda, PALETAS['Violeta nocturno']]) {
    const css = crearEstilosGlobales(tema);
    assert.match(css, new RegExp(`#root \\[data-study-list-row\\]\\[data-study-divider="true"\\] \\{\\s*border-bottom: 1px solid ${tema.line.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')} !important;`));
  }
});
