const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { CATEGORIAS_FORMULA } = cargarModulo('src/datos/catalogoFormulas.js');
const { errorLatex } = cargarModulo('src/datos/latexNotas.js');
const { CATEGORIAS_FORMA, svgDeForma } = cargarModulo('src/datos/formas.js');
const { botonesVisibles, ANCHOS_BARRA } = cargarModulo('src/datos/barraEditor.js');

test('todas las muestras del catálogo de fórmulas se pueden dibujar y no se repiten', () => {
  for (const categoria of CATEGORIAS_FORMULA) {
    for (const { latex } of categoria.plantillas) assert.equal(errorLatex(latex, true), '', latex);
    assert.equal(new Set(categoria.plantillas.map(item => item.latex)).size, categoria.plantillas.length, categoria.id);
  }
});

test('cada forma produce un SVG con el color elegido y sin marcadores pendientes', () => {
  const formas = CATEGORIAS_FORMA.flatMap(categoria => categoria.formas);
  assert.equal(new Set(formas.map(forma => forma.id)).size, formas.length);
  for (const forma of formas) {
    const svg = svgDeForma(forma, { color: 'red', relleno: true });
    assert.match(svg, /stroke="red"/);
    assert.doesNotMatch(svg, /"[CF]"|NaN|undefined/, forma.id);
  }
});

test('la barra de apuntes muestra más botones cuanto más ancha es', () => {
  const estrecha = botonesVisibles(400), media = botonesVisibles(700), ancha = botonesVisibles(1600);
  assert.ok(estrecha.size < media.size && media.size < ancha.size);
  for (const id of estrecha) assert.ok(media.has(id));
  assert.equal(ancha.size, Object.keys(ANCHOS_BARRA).length);
  assert.ok(media.has('formula') && media.has('forma'));
});
