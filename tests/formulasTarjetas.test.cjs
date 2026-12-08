const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { renderizarContenidoTarjeta } = cargarModulo('src/datos/formulasTarjetas.js', { 'katex/dist/katex.min.css': {} });

test('renderiza LaTeX y escapa HTML ajeno a KaTeX', () => {
  const html = renderizarContenidoTarjeta('<img src=x onerror=alert(1)> $$\\frac{a}{b}$$');
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /class="katex"/);
  assert.match(renderizarContenidoTarjeta('x \\(x^2\\)'), /class="katex"/);
});
