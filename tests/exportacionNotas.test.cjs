const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { nombreArchivoNota, htmlANotaMarkdown } = cargarModulo('src/datos/exportacionNotas.js');

global.Node = { TEXT_NODE: 3, ELEMENT_NODE: 1 };

const texto = nodeValue => ({ nodeType: Node.TEXT_NODE, nodeValue });
const elemento = (tagName, children = [], atributos = {}) => ({
  nodeType: Node.ELEMENT_NODE,
  tagName: tagName.toUpperCase(),
  childNodes: children,
  children,
  textContent: children.map(hijo => hijo.nodeValue || hijo.textContent || '').join(''),
  alt: atributos.alt || '',
  src: atributos.src || '',
  matches: selector => selector === '.formula-matematica[data-latex]' && Boolean(atributos['data-latex']),
  hasAttribute: nombre => Object.hasOwn(atributos, nombre),
  getAttribute: nombre => atributos[nombre] || null
});

test('crea nombres seguros conservando caracteres Unicode', () => {
  assert.equal(nombreArchivoNota('Álgebra lineal / matrices', 'md'), 'Álgebra-lineal-matrices.md');
  assert.equal(nombreArchivoNota('***', 'txt'), 'nota.txt');
});

test('convierte texto, encabezados, enlaces y fórmulas a Markdown', () => {
  const documento = elemento('div', [
    elemento('h2', [texto('Repaso')]),
    elemento('p', [texto('Ver '), elemento('a', [texto('el recurso')], { href: 'https://example.com' })]),
    elemento('span', [], { 'data-latex': '\\int_0^1 x\\,dx' })
  ]);
  assert.equal(htmlANotaMarkdown(documento), '## Repaso\n\nVer [el recurso](https://example.com)\n\n$$\n\\int_0^1 x\\,dx\n$$\n\n');
});
