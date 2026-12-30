const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { dividirFormulas, errorLatex, htmlDesdeTexto, htmlFormula, pareceLatex, quitarDelimitadores } = cargarModulo('src/datos/latexNotas.js');

const formulas = texto => dividirFormulas(texto).filter(p => p.tipo === 'formula').map(p => [p.valor, p.bloque]);

test('reconoce los delimitadores habituales y distingue centrada de en línea', () => {
  assert.deepEqual(formulas('La $E=mc^2$ y $$\\frac a b$$ fin'), [['E=mc^2', false], ['\\frac a b', true]]);
  assert.deepEqual(formulas('\\(x\\) y \\[y\\]'), [['x', false], ['y', true]]);
  assert.deepEqual(formulas('$$\n\\frac{a}{b}\n$$'), [['\\frac{a}{b}', true]]);
  assert.equal(formulas('\\begin{align}a&=b\\\\c&=d\\end{align}')[0][1], true);
});

test('no convierte precios, código ni dólares escapados', () => {
  for (const texto of ['cuesta $5 y $10 hoy', 'de $5 a $6', 'usa `$x$` aquí', '```\n$$x$$\n```', 'son \\$3 y \\$4', 'solo $ uno', '$$$$']) assert.deepEqual(formulas(texto), [], texto);
});

test('un $…$ que no es LaTeX correcto se queda como texto', () => {
  assert.deepEqual(formulas('raro $\\frac{a$ fin'), []);
  assert.equal(dividirFormulas('raro $\\frac{a$ fin').map(p => p.valor).join(''), 'raro $\\frac{a$ fin');
});

test('detecta LaTeX pegado sin delimitadores sin confundir texto corriente', () => {
  assert.equal(pareceLatex('\\frac{a}{b} = c'), true);
  assert.equal(pareceLatex('x_{i} + y'), true);
  for (const texto of ['C:\\Users\\nombre', 'usa \\frac para fracciones largas', 'hola mundo', '']) assert.equal(pareceLatex(texto), false, texto);
  assert.equal(htmlDesdeTexto('\\frac{a}{b}\n\\sqrt{x}').match(/data-latex/g).length, 2);
});

test('el texto pegado conserva párrafos y saltos y escapa el HTML', () => {
  assert.equal(htmlDesdeTexto('hola <b>'), 'hola &lt;b&gt;');
  assert.equal(htmlDesdeTexto('uno\ndos\n\ntres'), '<p>uno</p><p>dos</p><p>tres</p>');
  assert.equal(htmlDesdeTexto('antes\n$$x$$\ndespués'), `<p>antes</p>${htmlFormula('x')}<p>después</p>`);
});

test('entiende órdenes que KaTeX no conoce y explica los errores', () => {
  assert.equal(errorLatex('\\begin{eqnarray}a&=b\\end{eqnarray}'), '');
  assert.equal(errorLatex('a = b \\label{eq:uno}'), '');
  assert.notEqual(errorLatex('\\frac{a'), '');
});

test('el diálogo acepta la expresión con delimitadores', () => {
  assert.deepEqual(quitarDelimitadores('$$x^2$$'), { latex: 'x^2', bloque: true });
  assert.deepEqual(quitarDelimitadores('$x$'), { latex: 'x', bloque: false });
  assert.deepEqual(quitarDelimitadores('x'), { latex: 'x', bloque: null });
});

test('una fórmula guardada solo contiene LaTeX escapado', () => {
  assert.equal(htmlFormula('a<b', false), '<span class="formula-matematica formula-linea" data-latex="a&lt;b" contenteditable="false">$a&lt;b$</span>');
});
